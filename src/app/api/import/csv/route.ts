import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";
import { parseMediaStatus } from "@/lib/status";
import { normalizeWatchedDate } from "@/lib/watched-date";
import { transitionEntryStatus } from "@/lib/entry-status";

export async function POST(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "CSV file is required" }, { status: 400 });
  const text = await file.text();
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return Response.json({ imported: 0 });
  const headers = lines[0].split(",").map((value) => value.trim().replace(/^"|"$/g, ""));
  let imported = 0;
  const errors: Array<{ row: number; error: string }> = [];
  for (const [index, line] of lines.slice(1).entries()) {
    const values = line.match(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)?.map((value) =>
      value.replace(/^,/, "").replace(/^"|"$/g, "").replaceAll('""', '"'),
    ) ?? [];
    const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
    if (!row.title?.trim()) continue;
    const status = parseMediaStatus(row.status?.trim() || "watchlist");
    if (!status) {
      errors.push({ row: index + 2, error: "Unsupported status." });
      continue;
    }
    const precision = row.watched_date_precision?.trim() || undefined;
    if (precision && !["exact", "month", "year", "unknown"].includes(precision)) {
      errors.push({ row: index + 2, error: "Unsupported watched date precision." });
      continue;
    }
    const watchedDate = normalizeWatchedDate(row.finished_at?.trim() || undefined, precision as "exact" | "month" | "year" | "unknown" | undefined);
    if (!watchedDate) {
      errors.push({ row: index + 2, error: "Invalid watched date." });
      continue;
    }
    const releaseDate = row.release_date?.trim() || null;
    let titleLookup = supabaseAdmin
      .from("titles")
      .select("id")
      .eq("title", row.title.trim())
      .eq("type", row.type?.trim() || "movie");
    titleLookup = releaseDate ? titleLookup.eq("release_date", releaseDate) : titleLookup.is("release_date", null);
    const { data: matchedTitle, error: titleLookupError } = await titleLookup.limit(1).maybeSingle();
    if (titleLookupError) {
      errors.push({ row: index + 2, error: titleLookupError.message });
      continue;
    }
    let titleId = matchedTitle?.id;
    if (!titleId) {
      const { data: newTitle, error: titleError } = await supabaseAdmin
        .from("titles")
        .insert({
          title: row.title.trim(),
          type: row.type?.trim() || "movie",
          release_date: releaseDate,
        })
        .select("id")
        .single();
      if (titleError) {
        errors.push({ row: index + 2, error: titleError.message });
        continue;
      }
      titleId = newTitle.id;
    }
    const entryPayload = {
      rating: row.rating ? Number(row.rating) : null,
      is_favorite: ["true", "1", "yes"].includes(row.is_favorite?.trim().toLowerCase()),
      priority: row.priority?.trim() || null,
      recommended_by: row.recommended_by?.trim() || null,
      finished_at: watchedDate.value,
      watched_date_precision: watchedDate.precision,
      favorite_thoughts: row.favorite_thoughts?.trim() || null,
      notes: row.notes?.trim() || null,
    };
    const { data: existingEntry, error: lookupError } = await supabaseAdmin
      .from("entries")
      .select("id")
      .eq("user_id", userId)
      .eq("title_id", titleId)
      .maybeSingle();
    if (lookupError) {
      errors.push({ row: index + 2, error: lookupError.message });
      continue;
    }
    const write = existingEntry
      ? await supabaseAdmin.from("entries").update(entryPayload).eq("id", existingEntry.id).eq("user_id", userId).select().single()
      : await supabaseAdmin.from("entries").insert({
        ...entryPayload,
        user_id: userId,
        title_id: titleId,
        status: "unsorted",
      }).select().single();
    if (write.error) {
      errors.push({ row: index + 2, error: write.error.message });
      continue;
    }
    try {
      await transitionEntryStatus({
        userId,
        entryId: write.data.id,
        status,
        watchedOn: status === "completed" ? watchedDate.value : undefined,
        watchedDatePrecision: status === "completed" ? watchedDate.precision ?? undefined : undefined,
      });
      if (!existingEntry && status === "unsorted") {
        const { error: historyError } = await supabaseAdmin.from("status_history").insert({
          entry_id: write.data.id,
          status,
          previous_status: null,
          new_status: status,
        });
        if (historyError) throw new Error(historyError.message);
      }
      imported += 1;
    } catch (reason) {
      errors.push({ row: index + 2, error: reason instanceof Error ? reason.message : "Could not record title status." });
    }
  }
  return Response.json({ imported, errors });
}

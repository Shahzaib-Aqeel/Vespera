import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";
import { parseMediaStatus } from "@/lib/status";
import { normalizeWatchedDate } from "@/lib/watched-date";
import { transitionEntryStatus } from "@/lib/entry-status";

const editableFields = new Set([
  "rating", "is_favorite", "close_to_heart", "close_to_heart_reason", "heart_rank", "queue_rank",
  "priority", "added_from", "recommended_by", "recommended_why", "why_i_want_to_watch", "expectations",
  "started_at", "finished_at", "watched_date_precision", "watched_with", "watched_where", "watched_format",
  "moods", "rewatch_count", "rewatch_dates", "favorite_thoughts", "notes", "random_thoughts", "highlights",
  "favorite_quotes", "favorite_characters", "favorite_scenes", "lowlights", "spoiler_notes", "tags",
  "custom_fields", "dropped_at_episode", "dropped_reason", "progress", "episode_progress",
]);

function objectBody(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function entryChanges(body: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(body).filter(([key]) => editableFields.has(key)));
}

export async function GET(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ entries: [], configured: false });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { data, error } = await supabaseAdmin
    .from("entries")
    .select("*, titles(*)")
    .eq("user_id", userId)
    .order("added_at", { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ entries: data, configured: true });
}

export async function POST(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body = objectBody(await request.json());
  if (!body) return Response.json({ error: "Entry must be a JSON object" }, { status: 400 });
  if (typeof body.title_id !== "string") return Response.json({ error: "Title id is required" }, { status: 400 });
  const status = parseMediaStatus(body.status ?? "watchlist");
  if (!status) return Response.json({ error: "Choose a valid title status." }, { status: 400 });
  const rawPrecision = body.watched_date_precision;
  if (rawPrecision !== undefined && !["exact", "month", "year", "unknown"].includes(String(rawPrecision))) {
    return Response.json({ error: "Choose a valid watched date precision." }, { status: 400 });
  }
  const normalizedDate = status === "completed" && (body.finished_at !== undefined || rawPrecision !== undefined)
    ? normalizeWatchedDate(
      typeof body.finished_at === "string" ? body.finished_at : undefined,
      typeof rawPrecision === "string" ? rawPrecision as "exact" | "month" | "year" | "unknown" : undefined,
    )
    : null;
  if (status === "completed" && (body.finished_at !== undefined || rawPrecision !== undefined) && !normalizedDate) {
    return Response.json({ error: "Enter a valid watched date." }, { status: 400 });
  }
  const payload = entryChanges(body);
  if (normalizedDate) {
    payload.finished_at = normalizedDate.value;
    payload.watched_date_precision = normalizedDate.precision;
  }
  const { data, error } = await supabaseAdmin
    .from("entries")
    .insert({ ...payload, title_id: body.title_id, user_id: userId, status: "unsorted" })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  try {
    await transitionEntryStatus({
      userId,
      entryId: data.id,
      status,
      reason: typeof body.status_reason === "string" ? body.status_reason : undefined,
      watchedOn: status === "completed" ? normalizedDate?.value : undefined,
      watchedDatePrecision: status === "completed" ? normalizedDate?.precision ?? undefined : undefined,
    });
  } catch (reason) {
    await supabaseAdmin.from("entries").delete().eq("id", data.id).eq("user_id", userId);
    return Response.json({ error: reason instanceof Error ? reason.message : "Could not record entry status." }, { status: 400 });
  }
  if (status === "unsorted") {
    const { error: historyError } = await supabaseAdmin.from("status_history").insert({
      entry_id: data.id,
      status,
      previous_status: null,
      new_status: status,
    });
    if (historyError) return Response.json({ error: historyError.message }, { status: 400 });
  }
  const { data: savedEntry, error: savedEntryError } = await supabaseAdmin
    .from("entries")
    .select()
    .eq("id", data.id)
    .eq("user_id", userId)
    .single();
  if (savedEntryError) return Response.json({ error: savedEntryError.message }, { status: 500 });
  return Response.json({ entry: savedEntry }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body = objectBody(await request.json());
  if (!body || typeof body.id !== "string") return Response.json({ error: "Entry id is required" }, { status: 400 });
  const { id } = body;
  const changes = entryChanges(body);
  const requestedStatus = body.status === undefined ? null : parseMediaStatus(body.status);
  if (body.status !== undefined && !requestedStatus) {
    return Response.json({ error: "Choose a valid title status." }, { status: 400 });
  }
  if (requestedStatus) {
    const precision = body.watched_date_precision;
    if (precision !== undefined && !["exact", "month", "year", "unknown"].includes(String(precision))) {
      return Response.json({ error: "Choose a valid watched date precision." }, { status: 400 });
    }
    let watchedOn: string | null | undefined;
    if (requestedStatus === "completed" && (body.finished_at !== undefined || precision !== undefined)) {
      if (body.finished_at !== undefined && body.finished_at !== null && typeof body.finished_at !== "string") {
        return Response.json({ error: "Enter a valid watched date." }, { status: 400 });
      }
      const date = normalizeWatchedDate(
        typeof body.finished_at === "string" ? body.finished_at : undefined,
        typeof precision === "string" ? precision as "exact" | "month" | "year" | "unknown" : undefined,
      );
      if (!date) return Response.json({ error: "Enter a valid watched date." }, { status: 400 });
      watchedOn = date.value;
      changes.finished_at = date.value;
      changes.watched_date_precision = date.precision;
    }
    try {
      await transitionEntryStatus({
        userId,
        entryId: id,
        status: requestedStatus,
        reason: typeof body.status_reason === "string" ? body.status_reason : undefined,
        watchedOn,
        watchedDatePrecision: typeof precision === "string" ? precision as "exact" | "month" | "year" | "unknown" : undefined,
      });
    } catch (reason) {
      return Response.json({ error: reason instanceof Error ? reason.message : "Could not record entry status." }, { status: 400 });
    }
    delete changes.status_reason;
    if (requestedStatus === "completed") {
      delete changes.finished_at;
      delete changes.watched_date_precision;
    }
  }
  if (Object.keys(changes).length) {
    const { data, error } = await supabaseAdmin
      .from("entries")
      .update(changes)
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();
    if (error) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ entry: data });
  }
  const { data, error } = await supabaseAdmin.from("entries").select().eq("id", id).eq("user_id", userId).single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ entry: data });
}

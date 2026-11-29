import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";
import { transitionEntryStatus } from "@/lib/entry-status";
import { parseMediaStatus } from "@/lib/status";
import { normalizeWatchedDate } from "@/lib/watched-date";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  const body: unknown = await request.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Entry updates must be a JSON object" }, { status: 400 });
  }
  const changes = body as Record<string, unknown>;
  const { data: existingEntry, error: existingEntryError } = await supabaseAdmin
    .from("entries")
    .select("id, status, close_to_heart, close_to_heart_added_at")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (existingEntryError) return Response.json({ error: existingEntryError.message }, { status: 500 });
  if (!existingEntry) return Response.json({ error: "Entry not found" }, { status: 404 });
  const allowedFields = new Set([
    "rating", "is_favorite", "close_to_heart", "close_to_heart_reason",
    "heart_rank", "queue_rank", "priority", "added_from", "recommended_by", "recommended_why",
    "why_i_want_to_watch", "expectations", "started_at", "finished_at", "watched_date_precision",
    "watched_with", "watched_where", "watched_format", "moods", "rewatch_count", "rewatch_dates",
    "favorite_thoughts", "notes", "random_thoughts", "highlights", "favorite_quotes",
    "favorite_characters", "favorite_scenes", "lowlights", "spoiler_notes", "tags", "custom_fields",
    "dropped_at_episode", "dropped_reason", "progress", "episode_progress", "status_reason",
  ]);
  const entryChanges = Object.fromEntries(
    Object.entries(changes).filter(([key]) => allowedFields.has(key)),
  );
  const requestedStatus = changes.status === undefined ? undefined : parseMediaStatus(changes.status);
  if (changes.status !== undefined && !requestedStatus) {
    return Response.json({ error: "Choose a valid title status." }, { status: 400 });
  }

  if (requestedStatus) {
    const rawFinishedAt = changes.finished_at ?? changes.finishedAt;
    const rawPrecision = changes.watched_date_precision ?? changes.watchedDatePrecision;
    if (rawPrecision !== undefined && !["exact", "month", "year", "unknown"].includes(String(rawPrecision))) {
      return Response.json({ error: "Choose a valid watched date precision." }, { status: 400 });
    }
    const precision = rawPrecision === "exact" || rawPrecision === "month" || rawPrecision === "year" || rawPrecision === "unknown"
      ? rawPrecision
      : "exact";
    let watchedOn: string | null | undefined;
    if (requestedStatus === "completed" && (rawFinishedAt !== undefined || rawPrecision !== undefined)) {
      if (rawFinishedAt !== undefined && rawFinishedAt !== null && typeof rawFinishedAt !== "string") {
        return Response.json({ error: "Enter a valid watched date." }, { status: 400 });
      }
      const normalized = normalizeWatchedDate(
        typeof rawFinishedAt === "string" ? rawFinishedAt : undefined,
        precision,
      );
      if (!normalized) return Response.json({ error: "Enter a valid watched date." }, { status: 400 });
      watchedOn = normalized.value;
      entryChanges.watched_date_precision = normalized.precision ?? precision;
      entryChanges.finished_at = normalized.value;
    }
    const rawReason = changes.statusReason ?? changes.status_reason ?? changes.reason;
    if (typeof rawReason === "string") {
      entryChanges.status_reason = rawReason.trim() || null;
    }
    try {
      await transitionEntryStatus({
        userId,
        entryId: id,
        status: requestedStatus,
        reason: typeof rawReason === "string" ? rawReason : undefined,
        watchedOn,
        watchedDatePrecision: precision,
      });
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Could not record status history." }, { status: 400 });
    }
    delete entryChanges.status_reason;
    if (requestedStatus === "completed") {
      delete entryChanges.finished_at;
      delete entryChanges.watched_date_precision;
    }
    if (parseMediaStatus(existingEntry.status) === requestedStatus && typeof rawReason === "string") {
      entryChanges.status_reason = rawReason.trim() || null;
    }
  }

  const closeToHeart = changes.closeToHeart ?? changes.close_to_heart;
  if (closeToHeart !== undefined && typeof closeToHeart !== "boolean") {
    return Response.json({ error: "Close to My Heart must be enabled or disabled." }, { status: 400 });
  }
  if (closeToHeart !== undefined) {
    entryChanges.close_to_heart = closeToHeart;
    entryChanges.close_to_heart_added_at = closeToHeart
      ? existingEntry.close_to_heart && existingEntry.close_to_heart_added_at
        ? existingEntry.close_to_heart_added_at
        : new Date().toISOString()
      : null;
  }
  const closeReason = changes.closeToHeartReason ?? changes.close_to_heart_reason;
  if (closeReason !== undefined && closeReason !== null && typeof closeReason !== "string") {
    return Response.json({ error: "Close to My Heart notes must be text." }, { status: 400 });
  }
  if (closeReason !== undefined) entryChanges.close_to_heart_reason = typeof closeReason === "string" ? closeReason.trim() || null : null;
  if (changes.isFavorite !== undefined) entryChanges.is_favorite = changes.isFavorite === true;
  delete entryChanges.closeToHeart;
  delete entryChanges.closeToHeartReason;
  delete entryChanges.isFavorite;
  delete entryChanges.status;
  delete entryChanges.statusReason;
  delete entryChanges.reason;
  delete entryChanges.finishedAt;
  delete entryChanges.watchedDatePrecision;

  if (Object.keys(entryChanges).length === 0) return Response.json({ entry: null, statusChanged: Boolean(requestedStatus) });
  const { data, error } = await supabaseAdmin
    .from("entries")
    .update(entryChanges)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ entry: data, statusChanged: Boolean(requestedStatus) });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(_request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  const { error } = await supabaseAdmin
    .from("entries")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ deleted: true });
}

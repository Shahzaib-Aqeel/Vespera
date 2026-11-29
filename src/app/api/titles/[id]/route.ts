import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";
import { normalizeWatchedDate } from "@/lib/watched-date";
import { parseMediaStatus } from "@/lib/status";
import { transitionEntryStatus } from "@/lib/entry-status";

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
    return Response.json({ error: "Title updates must be a JSON object" }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const { data: entry, error: entryLookupError } = await supabaseAdmin
    .from("entries")
    .select("id, status")
    .eq("title_id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (entryLookupError) return Response.json({ error: entryLookupError.message }, { status: 500 });
  if (!entry) return Response.json({ error: "Title not found in your library" }, { status: 404 });

  const requestedStatus = input.status === undefined ? undefined : parseMediaStatus(input.status);
  if (input.status !== undefined && !requestedStatus) {
    return Response.json({ error: "Choose a valid title status." }, { status: 400 });
  }
  if (input.statusReason !== undefined && typeof input.statusReason !== "string") {
    return Response.json({ error: "Status notes must be text." }, { status: 400 });
  }
  const validPrecisions = ["exact", "month", "year", "unknown"];
  if (input.watchedDatePrecision !== undefined && !validPrecisions.includes(String(input.watchedDatePrecision))) {
    return Response.json({ error: "Choose a valid watched date precision." }, { status: 400 });
  }
  const watchedDate = normalizeWatchedDate(
    typeof input.finishedAt === "string" ? input.finishedAt : undefined,
    typeof input.watchedDatePrecision === "string" ? input.watchedDatePrecision as "exact" | "month" | "year" | "unknown" : undefined,
  );
  if (input.finishedAt !== undefined && !watchedDate) {
    return Response.json({ error: "Enter a valid watched date for the selected date precision." }, { status: 400 });
  }
  if (input.startedAt !== undefined && input.startedAt !== null
    && (typeof input.startedAt !== "string" || (input.startedAt.trim() && !normalizeWatchedDate(input.startedAt.trim(), "exact")))) {
    return Response.json({ error: "Enter a valid start date." }, { status: 400 });
  }
  const titlePayload: Record<string, unknown> = {};
  const mapping: Record<string, string> = {
    title: "title",
    originalTitle: "original_title",
    type: "type",
    releaseDate: "release_date",
    synopsis: "synopsis",
    posterUrl: "poster_url",
    backdropUrl: "backdrop_url",
    runtimeMinutes: "runtime_minutes",
    genres: "genres",
    originCountries: "origin_countries",
  };
  Object.entries(mapping).forEach(([key, column]) => {
    if (input[key] !== undefined) titlePayload[column] = input[key];
  });
  if (titlePayload.runtime_minutes !== undefined) {
    titlePayload.runtime_minutes = Number(titlePayload.runtime_minutes) || null;
  }
  let titleData: Record<string, unknown> | null = null;
  if (Object.keys(titlePayload).length) {
    const { data, error } = await supabaseAdmin
      .from("titles")
      .update(titlePayload)
      .eq("id", id)
      .select()
      .single();
    if (error) return Response.json({ error: error.message }, { status: 400 });
    titleData = data;
  } else {
    const { data, error } = await supabaseAdmin
      .from("titles")
      .select()
      .eq("id", id)
      .single();
    if (error) return Response.json({ error: error.message }, { status: 400 });
    titleData = data;
  }

  const entryPayload: Record<string, unknown> = {};
  const entryMapping: Record<string, string> = {
    rating: "rating",
    isFavorite: "is_favorite",
    closeToHeart: "close_to_heart",
    closeToHeartReason: "close_to_heart_reason",
    finishedAt: "finished_at",
    priority: "priority",
    recommendedBy: "recommended_by",
    whyIWantToWatch: "why_i_want_to_watch",
    favoriteThoughts: "favorite_thoughts",
    notes: "notes",
    randomThoughts: "random_thoughts",
    spoilerNotes: "spoiler_notes",
    watchedWhere: "watched_where",
    watchedFormat: "watched_format",
    watchedDatePrecision: "watched_date_precision",
    startedAt: "started_at",
  };
  Object.entries(entryMapping).forEach(([key, column]) => {
    if (input[key] !== undefined) entryPayload[column] = input[key];
  });
  if (typeof input.startedAt === "string" && !input.startedAt.trim()) delete entryPayload.started_at;
  if (input.finishedAt !== undefined) entryPayload.finished_at = watchedDate?.value;
  if (input.watchedLanguage !== undefined) {
    entryPayload.custom_fields = { watchedLanguage: String(input.watchedLanguage).trim() };
  }
  if (input.watchedDatePrecision === "unknown" && input.finishedAt === undefined) {
    entryPayload.finished_at = null;
  }
  if (input.statusReason !== undefined) entryPayload.status_reason = String(input.statusReason).trim() || null;
  if (entryPayload.rating !== undefined) {
    entryPayload.rating = Number(entryPayload.rating) || null;
  }

  if (requestedStatus) {
    try {
      await transitionEntryStatus({
        userId,
        entryId: entry.id,
        status: requestedStatus,
        reason: typeof input.statusReason === "string" ? input.statusReason : undefined,
        watchedOn: requestedStatus === "completed" ? watchedDate?.value : undefined,
        watchedDatePrecision: requestedStatus === "completed"
          ? watchedDate?.precision ?? (input.watchedDatePrecision as "exact" | "month" | "year" | "unknown" | undefined)
          : undefined,
      });
    } catch (reason) {
      return Response.json({ error: reason instanceof Error ? reason.message : "Could not record status history." }, { status: 400 });
    }
    if (parseMediaStatus(entry.status) !== requestedStatus) delete entryPayload.status_reason;
    if (requestedStatus === "completed") {
      delete entryPayload.finished_at;
      delete entryPayload.watched_date_precision;
    }
  }

  if (Object.keys(entryPayload).length) {
    const { error: entryError } = await supabaseAdmin
      .from("entries")
      .update(entryPayload)
      .eq("id", entry.id)
      .eq("user_id", userId);
    if (entryError) return Response.json({ error: entryError.message }, { status: 400 });
  }
  if (requestedStatus && typeof input.startedAt === "string" && input.startedAt.trim()
    && ["watching", "rewatching", "completed"].includes(requestedStatus)) {
    const startedAt = input.startedAt.trim();
    const sessionStartedAt = new Date(`${startedAt}T00:00:00.000Z`).toISOString();
    const sessionQuery = supabaseAdmin
      .from("watch_sessions")
      .select("id")
      .eq("entry_id", entry.id)
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(1);
    const { data: session, error: sessionLookupError } = requestedStatus === "completed"
      ? await sessionQuery.not("completed_at", "is", null).maybeSingle()
      : await sessionQuery.is("completed_at", null).maybeSingle();
    if (sessionLookupError) return Response.json({ error: sessionLookupError.message }, { status: 500 });
    if (session) {
      const { error: sessionError } = await supabaseAdmin
        .from("watch_sessions")
        .update({ started_at: sessionStartedAt })
        .eq("id", session.id)
        .eq("user_id", userId);
      if (sessionError) return Response.json({ error: sessionError.message }, { status: 400 });
    }
    if (entryPayload.started_at === undefined) {
      const { error: startedAtError } = await supabaseAdmin
        .from("entries")
        .update({ started_at: startedAt })
        .eq("id", entry.id)
        .eq("user_id", userId);
      if (startedAtError) return Response.json({ error: startedAtError.message }, { status: 400 });
    }
  }
  return Response.json({ title: titleData });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  const { data: entry } = await supabaseAdmin
    .from("entries")
    .select("id")
    .eq("title_id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!entry) return Response.json({ error: "Title not found in your library" }, { status: 404 });
  const { error: entryError } = await supabaseAdmin
    .from("entries")
    .delete()
    .eq("id", entry.id)
    .eq("user_id", userId);
  if (entryError) return Response.json({ error: entryError.message }, { status: 400 });
  return Response.json({ deleted: true });
}

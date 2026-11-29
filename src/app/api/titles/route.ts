import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getRequestUserId } from "@/lib/supabase";
import { titleInputSchema } from "@/lib/validation";
import { normalizeWatchedDate } from "@/lib/watched-date";
import { parseMediaStatus } from "@/lib/status";
import { transitionEntryStatus } from "@/lib/entry-status";

export async function POST(request: NextRequest) {
  if (!supabaseAdmin) {
    return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  }

  const parsed = titleInputSchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid title" }, { status: 400 });
  }
  const body = parsed.data;
  const watchedDate = normalizeWatchedDate(body.finishedAt, body.watchedDatePrecision);
  if (!watchedDate) {
    return Response.json({ error: "Enter a valid watched date for the selected date precision." }, { status: 400 });
  }
  if (body.startedAt && !normalizeWatchedDate(body.startedAt, "exact")) {
    return Response.json({ error: "Enter a valid start date." }, { status: 400 });
  }
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });

  const titlePayload = {
    tmdb_id: body.tmdbId ?? null,
    type: body.type ?? "movie",
    title: body.title.trim(),
    original_title: body.originalTitle?.trim() || null,
    release_date: body.releaseDate || null,
    release_status: body.releaseStatus || null,
    origin_countries: body.originCountries ?? [],
    original_language: body.originalLanguage || null,
    spoken_languages: body.spokenLanguages ?? [],
    runtime_minutes: body.runtimeMinutes ? Number(body.runtimeMinutes) : null,
    genres: body.genres ?? [],
    age_rating: body.ageRating || null,
    directors: body.directors ?? [],
    creators: body.creators ?? [],
    "cast": body.cast ?? [],
    composer: body.composer || null,
    studio: body.studio || null,
    network: body.network || null,
    franchise: body.franchise || null,
    franchise_order: body.franchiseOrder ? Number(body.franchiseOrder) : null,
    based_on: body.basedOn || null,
    tagline: body.tagline || null,
    synopsis: body.synopsis || null,
    poster_url: body.posterUrl || null,
    backdrop_url: body.backdropUrl || null,
    trailer_url: body.trailerUrl || null,
  };

  const { data: title, error: titleError } = await supabaseAdmin
    .from("titles")
    .upsert(titlePayload, { onConflict: body.tmdbId ? "tmdb_id" : undefined })
    .select()
    .single();

  if (titleError) {
    return Response.json({ error: titleError.message }, { status: 400 });
  }

  const desiredStatus = parseMediaStatus(body.status);
  if (!desiredStatus) return Response.json({ error: "Choose a valid title status." }, { status: 400 });
  const { data: existingEntry, error: existingEntryError } = await supabaseAdmin
    .from("entries")
    .select("id, status, close_to_heart, close_to_heart_added_at")
    .eq("user_id", userId)
    .eq("title_id", title.id)
    .maybeSingle();
  if (existingEntryError) return Response.json({ error: existingEntryError.message }, { status: 500 });

  const entryPayload = {
    user_id: userId,
    title_id: title.id,
    rating: body.rating ? Number(body.rating) : null,
    is_favorite: Boolean(body.isFavorite),
    close_to_heart: Boolean(body.closeToHeart),
    close_to_heart_reason: body.closeToHeartReason?.trim() || null,
    close_to_heart_added_at: body.closeToHeart
      ? existingEntry?.close_to_heart && existingEntry.close_to_heart_added_at
        ? existingEntry.close_to_heart_added_at
        : new Date().toISOString()
      : null,
    heart_rank: body.heartRank ? Number(body.heartRank) : null,
    queue_rank: body.queueRank ? Number(body.queueRank) : null,
    priority: body.priority ?? null,
    added_from: body.addedFrom || null,
    recommended_by: body.recommendedBy || null,
    recommended_why: body.recommendedWhy || null,
    why_i_want_to_watch: body.whyIWantToWatch || null,
    expectations: body.expectations ? Number(body.expectations) : null,
    started_at: body.startedAt || null,
    finished_at: watchedDate.value,
    watched_date_precision: watchedDate.precision,
    status_reason: body.statusReason?.trim() || null,
    watched_with: body.watchedWith ?? [],
    watched_where: body.watchedWhere || null,
    watched_format: body.watchedFormat || null,
    custom_fields: body.watchedLanguage ? { watchedLanguage: body.watchedLanguage } : {},
    moods: body.moods ?? [],
    favorite_thoughts: body.favoriteThoughts || null,
    notes: body.notes || null,
    random_thoughts: body.randomThoughts || null,
    highlights: body.highlights ?? [],
    lowlights: body.lowlights ?? [],
    spoiler_notes: body.spoilerNotes || null,
    tags: body.tags ?? [],
  };

  let entry: Record<string, unknown> | null;
  if (existingEntry) {
    const inputColumns: Record<string, string> = {
      rating: "rating",
      isFavorite: "is_favorite",
      closeToHeart: "close_to_heart",
      closeToHeartReason: "close_to_heart_reason",
      heartRank: "heart_rank",
      queueRank: "queue_rank",
      priority: "priority",
      addedFrom: "added_from",
      recommendedBy: "recommended_by",
      recommendedWhy: "recommended_why",
      whyIWantToWatch: "why_i_want_to_watch",
      expectations: "expectations",
      startedAt: "started_at",
      finishedAt: "finished_at",
      watchedDatePrecision: "watched_date_precision",
      statusReason: "status_reason",
      watchedWith: "watched_with",
      watchedWhere: "watched_where",
      watchedFormat: "watched_format",
      watchedLanguage: "custom_fields",
      moods: "moods",
      favoriteThoughts: "favorite_thoughts",
      notes: "notes",
      randomThoughts: "random_thoughts",
      highlights: "highlights",
      lowlights: "lowlights",
      spoilerNotes: "spoiler_notes",
      tags: "tags",
    };
    const providedColumns = new Set(
      (Object.entries(inputColumns) as [keyof typeof body, string][])
        .filter(([key]) => {
          const value = body[key];
          if (key === "isFavorite" || key === "closeToHeart") return value === true;
          if (key === "finishedAt") return Boolean(value) || body.watchedDatePrecision === "unknown";
          if (key === "watchedDatePrecision") return value !== undefined;
          if (Array.isArray(value)) return value.length > 0;
          if (typeof value === "string") return value.trim().length > 0;
          return value !== undefined && value !== null;
        })
        .map(([, column]) => column),
    );
    if (body.closeToHeart === true) providedColumns.add("close_to_heart_added_at");
    if (body.watchedDatePrecision === "unknown") providedColumns.add("finished_at");
    const existingPayload = Object.fromEntries(
      Object.entries(entryPayload).filter(([key]) => providedColumns.has(key)),
    );
    if (Object.keys(existingPayload).length) {
      const { data, error: updateError } = await supabaseAdmin
        .from("entries")
        .update(existingPayload)
        .eq("id", existingEntry.id)
        .eq("user_id", userId)
        .select()
        .single();
      if (updateError) return Response.json({ error: updateError.message }, { status: 400 });
      entry = data;
    } else {
      entry = existingEntry;
    }
  } else {
    const { data, error: insertError } = await supabaseAdmin
      .from("entries")
      .insert({ ...entryPayload, status: "unsorted" })
      .select()
      .single();
    if (insertError) return Response.json({ error: insertError.message }, { status: 400 });
    entry = data;
  }

  if (!entry || typeof entry.id !== "string") {
    return Response.json({ error: "Could not retrieve the saved library entry." }, { status: 500 });
  }
  let savedEntry: unknown = entry;
  try {
    savedEntry = await transitionEntryStatus({
      userId,
      entryId: entry.id,
      status: desiredStatus,
      reason: body.statusReason,
      watchedOn: desiredStatus === "completed" ? watchedDate.value : undefined,
      watchedDatePrecision: desiredStatus === "completed" ? watchedDate.precision ?? undefined : undefined,
    });
  } catch (reason) {
    if (!existingEntry) {
      await supabaseAdmin.from("entries").delete().eq("id", entry.id).eq("user_id", userId);
    }
    return Response.json({ error: reason instanceof Error ? reason.message : "Could not record title status." }, { status: 400 });
  }

  if (["watching", "rewatching", "completed"].includes(desiredStatus) && body.startedAt) {
    const sessionStartedAt = new Date(`${body.startedAt}T00:00:00.000Z`).toISOString();
    let sessionQuery = supabaseAdmin
      .from("watch_sessions")
      .update({ started_at: sessionStartedAt })
      .eq("entry_id", entry.id)
      .eq("user_id", userId);
    sessionQuery = desiredStatus === "completed"
      ? sessionQuery.not("completed_at", "is", null)
      : sessionQuery.is("completed_at", null);
    const { error: sessionError } = await sessionQuery;
    if (sessionError) return Response.json({ error: sessionError.message }, { status: 400 });
    const { error: startDateError } = await supabaseAdmin
      .from("entries")
      .update({ started_at: body.startedAt })
      .eq("id", entry.id)
      .eq("user_id", userId);
    if (startDateError) return Response.json({ error: startDateError.message }, { status: 400 });
  }

  if (!existingEntry && desiredStatus === "unsorted") {
    const { error: historyError } = await supabaseAdmin.from("status_history").insert({
      entry_id: entry.id,
      status: desiredStatus,
      previous_status: null,
      new_status: desiredStatus,
      reason: body.statusReason?.trim() || null,
    });
    if (historyError) return Response.json({ error: historyError.message }, { status: 400 });
  }

  return Response.json({ title, entry: savedEntry }, { status: existingEntry ? 200 : 201 });
}

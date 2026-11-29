import { connection } from "next/server";
import { supabaseAdmin } from "./supabase";
import { createServerSupabase } from "./supabase-server";
import type { EpisodeProgress, MediaType, ReelTitle } from "./types";
import { normalizeMediaStatus } from "./status";

function mapEpisodeProgress(value: unknown): EpisodeProgress[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): EpisodeProgress[] => {
    if (!item || typeof item !== "object") return [];
    const episode = item as Record<string, unknown>;
    const season = Number(episode.season);
    const episodeNumber = Number(episode.episode);
    if (!Number.isInteger(season) || !Number.isInteger(episodeNumber)) return [];
    return [{
      season,
      episode: episodeNumber,
      watched: episode.watched === true,
    }];
  });
}

function mapProgressPercent(value: unknown, episodeProgress: EpisodeProgress[]) {
  if (episodeProgress.length) {
    return Math.round((episodeProgress.filter((item) => item.watched).length / episodeProgress.length) * 100);
  }
  if (!value || typeof value !== "object" || !("percent" in value)) return undefined;
  const percent = Number(value.percent);
  return Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : undefined;
}

function mapFavoriteScenes(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): string[] => {
    if (typeof item === "string") return [item];
    if (!item || typeof item !== "object" || !("text" in item)) return [];
    return typeof item.text === "string" ? [item.text] : [];
  });
}

export async function getLibrary({ includeArchived = false }: { includeArchived?: boolean } = {}) {
  await connection();
  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];
  if (!supabaseAdmin) throw new Error("Supabase is not configured for library reads.");

  const libraryQuery = supabaseAdmin
    .from("entries")
    .select("id, title_id, added_at, rating, status, status_before_archive, status_reason, is_favorite, close_to_heart, close_to_heart_reason, close_to_heart_added_at, heart_rank, queue_rank, priority, recommended_by, recommended_why, started_at, finished_at, watched_date_precision, watched_where, watched_format, custom_fields, highlights, lowlights, favorite_quotes, favorite_characters, favorite_scenes, spoiler_notes, progress, episode_progress, notes, random_thoughts, favorite_thoughts, moods, tags, titles(id, tmdb_id, type, title, original_title, release_date, runtime_minutes, genres, origin_countries, spoken_languages, poster_url, backdrop_url, synopsis, directors, cast)")
    .eq("user_id", userData.user.id)
    .order("added_at", { ascending: false });
  const { data, error } = await (includeArchived ? libraryQuery : libraryQuery.neq("status", "archived"));
  if (error) throw new Error(`Could not load your library: ${error.message}`);

  return (data ?? []).map((entry): ReelTitle => {
    const relatedTitle: unknown = entry.titles;
    const titleValue = Array.isArray(relatedTitle) ? relatedTitle[0] : relatedTitle;
    const title = titleValue && typeof titleValue === "object"
      ? titleValue as Record<string, unknown>
      : {};
    const episodeProgress = mapEpisodeProgress(entry.episode_progress);
    const customFields = entry.custom_fields && typeof entry.custom_fields === "object"
      ? entry.custom_fields as Record<string, unknown>
      : {};
    const tmdbId = title?.tmdb_id as number | null;
    return {
      id: String(title?.id ?? entry.title_id),
      entryId: String(entry.id),
      addedAt: entry.added_at ? String(entry.added_at) : undefined,
      tmdbId: tmdbId ?? undefined,
      type: String(title?.type ?? "movie") as MediaType,
      title: String(title?.title ?? "Untitled"),
      originalTitle: title?.original_title ? String(title.original_title) : undefined,
      releaseDate: title?.release_date ? String(title.release_date) : undefined,
      year: title?.release_date ? Number(String(title.release_date).slice(0, 4)) || 0 : 0,
      runtime: title?.runtime_minutes ? Number(title.runtime_minutes) : undefined,
      genres: Array.isArray(title?.genres) ? title.genres.map(String) : [],
      countries: Array.isArray(title?.origin_countries) ? title.origin_countries.map(String) : [],
      languages: Array.isArray(title?.spoken_languages) ? title.spoken_languages.map(String) : [],
      poster: String(title?.poster_url ?? "/next.svg"),
      backdrop: title?.backdrop_url ? String(title.backdrop_url) : undefined,
      synopsis: String(title?.synopsis ?? ""),
      rating: entry.rating ? Number(entry.rating) : 0,
      status: normalizeMediaStatus(entry.status),
      archivedFromStatus: entry.status_before_archive
        ? normalizeMediaStatus(entry.status_before_archive)
        : undefined,
      statusReason: entry.status_reason ? String(entry.status_reason) : undefined,
      isFavorite: Boolean(entry.is_favorite),
      closeToHeart: Boolean(entry.close_to_heart),
      closeToHeartReason: entry.close_to_heart_reason ? String(entry.close_to_heart_reason) : undefined,
      closeToHeartAddedAt: entry.close_to_heart_added_at ? String(entry.close_to_heart_added_at) : undefined,
      heartRank: entry.heart_rank ? Number(entry.heart_rank) : undefined,
      queueRank: entry.queue_rank ? Number(entry.queue_rank) : undefined,
      priority: entry.priority ? (String(entry.priority) as ReelTitle["priority"]) : undefined,
      recommendedBy: entry.recommended_by ? String(entry.recommended_by) : undefined,
      recommendedWhy: entry.recommended_why ? String(entry.recommended_why) : undefined,
      startedAt: entry.started_at ? String(entry.started_at) : undefined,
      watchedDate: entry.finished_at ? String(entry.finished_at) : undefined,
      watchedDatePrecision: entry.watched_date_precision === "exact" || entry.watched_date_precision === "month" || entry.watched_date_precision === "year" || entry.watched_date_precision === "unknown"
        ? entry.watched_date_precision
        : undefined,
      watchedWhere: entry.watched_where ? String(entry.watched_where) : undefined,
      watchedFormat: entry.watched_format ? String(entry.watched_format) : undefined,
      watchedLanguage: typeof customFields.watchedLanguage === "string" ? customFields.watchedLanguage : undefined,
      moods: Array.isArray(entry.moods) ? entry.moods.map(String) : [],
      progress: mapProgressPercent(entry.progress, episodeProgress),
      seasons: new Set(episodeProgress.map((item) => item.season)).size || undefined,
      episodes: episodeProgress.length || undefined,
      episodeProgress,
      notes: entry.notes ? String(entry.notes) : undefined,
      randomThoughts: entry.random_thoughts ? String(entry.random_thoughts) : undefined,
      favoriteThoughts: entry.favorite_thoughts ? String(entry.favorite_thoughts) : undefined,
      favoriteQuotes: Array.isArray(entry.favorite_quotes) ? entry.favorite_quotes.map(String) : [],
      favoriteCharacters: Array.isArray(entry.favorite_characters) ? entry.favorite_characters.map(String) : [],
      favoriteScenes: mapFavoriteScenes(entry.favorite_scenes),
      spoilerNotes: entry.spoiler_notes ? String(entry.spoiler_notes) : undefined,
      highlights: Array.isArray(entry.highlights) ? entry.highlights.map(String) : [],
      lowlights: Array.isArray(entry.lowlights) ? entry.lowlights.map(String) : [],
      tags: Array.isArray(entry.tags) ? entry.tags.map((tag: unknown) => String(tag)) : [],
      directors: Array.isArray(title?.directors) ? title.directors.map(String) : [],
      cast: Array.isArray(title?.cast)
        ? title.cast.flatMap((person: unknown) => {
          if (!person || typeof person !== "object" || !("name" in person)) return [];
          const item = person as { name?: unknown; character?: unknown };
          return [{ name: String(item.name), character: item.character ? String(item.character) : undefined }];
        })
        : [],
    };
  });
}

export async function getHomeLibrary() {
  await import("next/server").then(({ connection }) => connection());
  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];
  if (!supabaseAdmin) throw new Error("Supabase is not configured for dashboard reads.");

  const { data, error } = await supabaseAdmin
    .from("entries")
    .select("id, status, rating, is_favorite, close_to_heart, close_to_heart_reason, heart_rank, queue_rank, progress, episode_progress, added_at, started_at, finished_at, watched_date_precision, notes, favorite_thoughts, random_thoughts, favorite_quotes, moods, tags, titles(id, type, title, release_date, runtime_minutes, genres, poster_url, backdrop_url, synopsis)")
    .eq("user_id", userData.user.id)
    .neq("status", "archived")
    .order("added_at", { ascending: false });
  if (error) throw new Error(`Could not load your dashboard: ${error.message}`);

  return (data ?? []).map((entry): ReelTitle => {
    const relatedTitle: unknown = entry.titles;
    const titleValue = Array.isArray(relatedTitle) ? relatedTitle[0] : relatedTitle;
    const title = titleValue && typeof titleValue === "object"
      ? Object.fromEntries(Object.entries(titleValue))
      : {};
    const episodeProgress = mapEpisodeProgress(entry.episode_progress);
    return {
      id: String(title?.id ?? entry.id),
      entryId: String(entry.id),
      addedAt: entry.added_at ? String(entry.added_at) : undefined,
      startedAt: entry.started_at ? String(entry.started_at) : undefined,
      type: String(title?.type ?? "movie") as MediaType,
      title: String(title?.title ?? "Untitled"),
      releaseDate: title?.release_date ? String(title.release_date) : undefined,
      year: title?.release_date ? Number(String(title.release_date).slice(0, 4)) || 0 : 0,
      runtime: title?.runtime_minutes ? Number(title.runtime_minutes) : undefined,
      genres: Array.isArray(title?.genres) ? title.genres.map(String) : [],
      moods: Array.isArray(entry.moods) ? entry.moods.map(String) : [],
      poster: String(title?.poster_url ?? "/next.svg"),
      backdrop: title?.backdrop_url ? String(title.backdrop_url) : undefined,
      synopsis: String(title?.synopsis ?? ""),
      rating: entry.rating ? Number(entry.rating) : 0,
      status: normalizeMediaStatus(entry.status),
      isFavorite: Boolean(entry.is_favorite),
      closeToHeart: Boolean(entry.close_to_heart),
      closeToHeartReason: entry.close_to_heart_reason ? String(entry.close_to_heart_reason) : undefined,
      heartRank: entry.heart_rank ? Number(entry.heart_rank) : undefined,
      queueRank: entry.queue_rank ? Number(entry.queue_rank) : undefined,
      progress: mapProgressPercent(entry.progress, episodeProgress),
      episodeProgress,
      watchedDate: entry.finished_at ? String(entry.finished_at) : undefined,
      watchedDatePrecision: entry.watched_date_precision === "exact" || entry.watched_date_precision === "month" || entry.watched_date_precision === "year" || entry.watched_date_precision === "unknown"
        ? entry.watched_date_precision
        : undefined,
      notes: entry.notes ? String(entry.notes) : undefined,
      favoriteThoughts: entry.favorite_thoughts ? String(entry.favorite_thoughts) : undefined,
      randomThoughts: entry.random_thoughts ? String(entry.random_thoughts) : undefined,
      favoriteQuotes: Array.isArray(entry.favorite_quotes) ? entry.favorite_quotes.map(String) : [],
      tags: Array.isArray(entry.tags) ? entry.tags.map(String) : [],
    };
  });
}

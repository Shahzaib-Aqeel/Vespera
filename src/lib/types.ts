import type { MediaStatus } from "@/lib/status";

export type { MediaStatus } from "@/lib/status";

export type MediaType =
  | "movie"
  | "series"
  | "miniseries"
  | "anime"
  | "documentary"
  | "short"
  | "special"
  | "other";

export interface EpisodeProgress {
  season: number;
  episode: number;
  watched: boolean;
}

export interface ReelTitle {
  id: string;
  entryId?: string;
  addedAt?: string;
  tmdbId?: number;
  type: MediaType;
  title: string;
  originalTitle?: string;
  releaseDate?: string;
  year: number;
  runtime?: number;
  genres: string[];
  countries?: string[];
  languages?: string[];
  poster: string;
  backdrop?: string;
  synopsis: string;
  rating: number;
  status: MediaStatus;
  archivedFromStatus?: MediaStatus;
  statusReason?: string;
  isFavorite: boolean;
  closeToHeart?: boolean;
  closeToHeartReason?: string;
  closeToHeartAddedAt?: string;
  heartRank?: number;
  queueRank?: number;
  priority?: "low" | "medium" | "high" | "must";
  moods?: string[];
  recommendedBy?: string;
  recommendedWhy?: string;
  startedAt?: string;
  watchedDate?: string;
  watchedDatePrecision?: "exact" | "month" | "year" | "unknown";
  watchedWhere?: string;
  watchedLanguage?: string;
  watchedFormat?: string;
  progress?: number;
  seasons?: number;
  episodes?: number;
  episodeProgress?: EpisodeProgress[];
  notes?: string;
  randomThoughts?: string;
  favoriteThoughts?: string;
  favoriteQuotes?: string[];
  favoriteCharacters?: string[];
  favoriteScenes?: string[];
  spoilerNotes?: string;
  highlights?: string[];
  lowlights?: string[];
  tags: string[];
  directors?: string[];
  cast?: Array<{ name: string; character?: string }>;
}

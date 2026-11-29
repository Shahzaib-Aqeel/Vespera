export const MEDIA_STATUSES = [
  "want_to_watch",
  "watchlist",
  "queued",
  "watching",
  "rewatching",
  "on_hold",
  "completed",
  "dropped",
  "archived",
  "unsorted",
] as const;

export type MediaStatus = typeof MEDIA_STATUSES[number] | "watched";

export const STATUS_LABELS: Record<MediaStatus, string> = {
  want_to_watch: "Want to Watch",
  watchlist: "Watchlist",
  queued: "Queued",
  watching: "Watching",
  rewatching: "Rewatching",
  on_hold: "On Hold",
  completed: "Completed",
  dropped: "Dropped",
  archived: "Archived",
  unsorted: "Unsorted",
  watched: "Completed",
};

export function normalizeMediaStatus(value: unknown): MediaStatus {
  if (value === "watched") return "completed";
  if (typeof value === "string" && MEDIA_STATUSES.includes(value as typeof MEDIA_STATUSES[number])) {
    return value as MediaStatus;
  }
  return "unsorted";
}

export function parseMediaStatus(value: unknown): MediaStatus | null {
  if (value === "watched") return "completed";
  return typeof value === "string" && MEDIA_STATUSES.includes(value as typeof MEDIA_STATUSES[number])
    ? value as MediaStatus
    : null;
}

export function isCompletedStatus(status: MediaStatus) {
  return status === "completed" || status === "watched";
}

export function isQueuedStatus(status: MediaStatus) {
  return status === "queued" || status === "watchlist" || status === "want_to_watch";
}

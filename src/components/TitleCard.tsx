"use client";

import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import type { ReelTitle } from "@/lib/types";
import { MEDIA_STATUSES, STATUS_LABELS } from "@/lib/status";

export default function TitleCard({
  title,
  compact = false,
  selected = false,
  onSelect,
}: {
  title: ReelTitle;
  compact?: boolean;
  selected?: boolean;
  onSelect?: (id: string) => void;
}) {
  const poster = title.poster.replace(/\/t\/p\/(?:w342|w500|w780|original)\//, "/t/p/w185/");
  const router = useRouter();
  const [favorite, setFavorite] = useState(title.isFavorite);
  const [status, setStatus] = useState(title.status);
  const [undoStatus, setUndoStatus] = useState<ReelTitle["status"] | null>(null);
  const [actionError, setActionError] = useState("");
  const toggleFavorite = async () => {
    if (!title.entryId) {
      setFavorite((current) => !current);
      return;
    }
    const previous = favorite;
    setFavorite(!previous);
    setActionError("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const response = await fetch(`/api/entries/${title.entryId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ is_favorite: !previous }),
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error ?? "Could not update favorite.");
      }
      router.refresh();
    } catch (error) {
      setFavorite(previous);
      setActionError(error instanceof Error ? error.message : "Could not update favorite.");
    }
  };
  const changeStatus = async (nextStatus: ReelTitle["status"], allowUndo = true) => {
    const previous = status;
    let reason: string | null = null;
    if (allowUndo && (nextStatus === "dropped" || nextStatus === "on_hold")) {
      const answer = window.prompt(nextStatus === "dropped" ? "Why did you drop it? (optional)" : "Why is it on hold? (optional)");
      if (answer === null) return;
      reason = answer.trim();
    }
    setStatus(nextStatus);
    setActionError("");
    if (!title.entryId) {
      setStatus(previous);
      setActionError("This title is not connected to a saved library entry.");
      return;
    }
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const response = await fetch(`/api/entries/${title.entryId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: nextStatus, ...(reason ? { statusReason: reason } : {}) }),
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error ?? "Could not update title status.");
      }
      if (allowUndo) setUndoStatus(previous);
      router.refresh();
    } catch (error) {
      setStatus(previous);
      setActionError(error instanceof Error ? error.message : "Could not update title status.");
    }
  };
  return (
    <article className={`title-card ${compact ? "compact" : ""}`}>
      <Link href={`/title/${title.id}`} className="title-card-poster">
        <img src={poster} alt={`${title.title} poster`} loading="lazy" decoding="async" />
        {typeof title.queueRank === "number" && <span className="rank-badge">#{title.queueRank}</span>}
          {(title.status === "watching" || title.status === "rewatching") && typeof title.progress === "number" && (
          <span className="card-progress"><span style={{ width: `${title.progress}%` }} /></span>
        )}
        <span className="rating-badge"><Star size={12} fill="currentColor" /> {title.rating}</span>
      </Link>
      {onSelect && (
        <label className={`card-bulk-select ${selected ? "selected" : ""}`}>
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onSelect(title.id)}
            aria-label={`Select ${title.title} for bulk status change`}
          />
          <span aria-hidden="true" />
        </label>
      )}
      <button className={`card-heart ${favorite ? "hearted" : ""}`} onClick={toggleFavorite} aria-label={`Favorite ${title.title}`}>
        <Heart size={16} fill={favorite ? "currentColor" : "none"} />
      </button>
      <h3>{title.title}</h3>
      {title.entryId ? (
        <div className="card-control-row">
          <select
            className="card-status-select"
            value={status}
            onChange={(event) => changeStatus(event.target.value as ReelTitle["status"])}
            aria-label={`Status for ${title.title}`}
          >
            {MEDIA_STATUSES.filter((value) => value !== "archived" || title.status === "archived").map((value) => (
              <option value={value} key={value}>{STATUS_LABELS[value]}</option>
            ))}
          </select>
        </div>
      ) : (
        <p>{title.year} · {status.replace("_", " ")}</p>
      )}
      {actionError && <small className="card-action-error" role="alert">{actionError}</small>}
      {undoStatus && (
        <button
          type="button"
          className="card-undo-status"
          onClick={() => {
            const previous = undoStatus;
            setUndoStatus(null);
            void changeStatus(previous, false);
          }}
        >Undo status change</button>
      )}
    </article>
  );
}

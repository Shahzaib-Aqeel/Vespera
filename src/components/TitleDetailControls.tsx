"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import type { ReelTitle } from "@/lib/types";
import { formatWatchedDate } from "@/lib/watched-date";
import { STATUS_LABELS, normalizeMediaStatus } from "@/lib/status";

export function FavoriteToggle({
  titleId,
  entryId,
  isFavorite,
}: {
  titleId: string;
  entryId?: string;
  isFavorite: boolean;
}) {
  const router = useRouter();
  const [favoriteOverride, setFavoriteOverride] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const favorite = favoriteOverride ?? isFavorite;

  const toggle = async () => {
    if (!entryId) {
      setError("This title does not have a library entry to update.");
      return;
    }
    const next = !favorite;
    setFavoriteOverride(next);
    setError("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to update favorites.");
      const response = await fetch(`/api/titles/${titleId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isFavorite: next }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not update favorite.");
      router.refresh();
    } catch (reason) {
      setFavoriteOverride(null);
      setError(reason instanceof Error ? reason.message : "Could not update favorite.");
    }
  };

  return (
    <div className="detail-favorite-control">
      <button className="secondary-button" onClick={() => void toggle()} aria-pressed={favorite}>
        <Heart size={16} fill={favorite ? "currentColor" : "none"} />
        {favorite ? "Favorited" : "Favorite"}
      </button>
      {error && <span className="detail-action-error" role="alert">{error}</span>}
    </div>
  );
}

const tabs = ["Overview", "Episodes", "My Notes", "Activity"] as const;
type DetailTab = typeof tabs[number];

export function TitleDetailTabs({ title }: { title: ReelTitle }) {
  const [active, setActive] = useState<DetailTab>("Overview");
  const [activity, setActivity] = useState<{
    statusHistory: Array<{ id: string; previous_status: string | null; new_status: string; reason: string | null; changed_at: string }>;
    sessions: Array<{ id: string; session_type: string; started_at: string; completed_at: string | null; watched_on: string | null; watched_date_precision: string; notes: string | null }>;
  } | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");
  const hasEpisodes = title.type === "series" || title.type === "anime" || title.type === "miniseries";
  const visibleTabs = hasEpisodes ? tabs : tabs.filter((tab) => tab !== "Episodes");

  useEffect(() => {
    if (active !== "Activity" || !title.entryId || activity) return;
    let cancelled = false;
    const loadActivity = async () => {
      setActivityLoading(true);
      setActivityError("");
      try {
        const supabase = createBrowserSupabase();
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) throw new Error("Sign in to view this title's activity.");
        const response = await fetch(`/api/entries/${title.entryId}/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not load title activity.");
        if (!cancelled) setActivity(payload);
      } catch (reason) {
        if (!cancelled) setActivityError(reason instanceof Error ? reason.message : "Could not load title activity.");
      } finally {
        if (!cancelled) setActivityLoading(false);
      }
    };
    void loadActivity();
    return () => { cancelled = true; };
  }, [active, activity, title.entryId]);

  return (
    <>
      <div className="detail-tabs glass-panel" role="tablist" aria-label="Title details">
        {visibleTabs.map((tab) => (
          <button
            type="button"
            className={active === tab ? "filter-active" : ""}
            role="tab"
            aria-selected={active === tab}
            aria-controls="title-detail-panel"
            key={tab}
            onClick={() => setActive(tab)}
          >{tab}</button>
        ))}
      </div>
      <section className="detail-grid" id="title-detail-panel" role="tabpanel">
        {active === "Overview" && (
          <>
            <article className="glass-panel detail-panel"><p className="eyebrow">MY RATING</p><strong className="big-rating">{title.rating || "—"}</strong></article>
            <article className="glass-panel detail-panel"><p className="eyebrow">YOUR THOUGHTS</p><h3>{title.favoriteThoughts || "No favorite thoughts yet."}</h3></article>
            <article className="glass-panel detail-panel"><p className="eyebrow">RECOMMENDED BY</p><h3>{title.recommendedBy || "Not recorded"}</h3></article>
          </>
        )}
        {active === "Episodes" && hasEpisodes && (
          <article className="glass-panel detail-panel detail-tab-wide">
            <p className="eyebrow">SERIES PROGRESS</p>
            <h3>{title.episodes
              ? `${title.episodeProgress?.filter((episode) => episode.watched).length ?? 0} of ${title.episodes} episodes watched`
              : "Track each episode as you watch."}</h3>
            <Link className="continue-button" href={`/title/${title.id}/episodes`}>Open episode tracker</Link>
          </article>
        )}
        {active === "My Notes" && (
          <>
            <article className="glass-panel detail-panel"><p className="eyebrow">NOTES</p><h3>{title.notes || "No notes yet."}</h3></article>
            <article className="glass-panel detail-panel"><p className="eyebrow">FAVORITE THOUGHTS</p><h3>{title.favoriteThoughts || "No favorite thoughts yet."}</h3></article>
            <article className="glass-panel detail-panel"><p className="eyebrow">RANDOM THOUGHTS</p><h3>{title.randomThoughts || "No random thoughts yet."}</h3></article>
          </>
        )}
        {active === "Activity" && (
          <>
            <article className="glass-panel detail-panel"><p className="eyebrow">CURRENT STATUS</p><h3>{title.status.replaceAll("_", " ")}</h3></article>
            <article className="glass-panel detail-panel"><p className="eyebrow">ADDED TO LIBRARY</p><h3>{title.addedAt ? new Date(title.addedAt).toLocaleDateString() : "Date not recorded"}</h3></article>
            <article className="glass-panel detail-panel"><p className="eyebrow">LAST WATCHED</p><h3>{formatWatchedDate(title.watchedDate, title.watchedDatePrecision)}</h3></article>
            <article className="glass-panel detail-panel detail-tab-wide">
              <p className="eyebrow">STATUS HISTORY & WATCH SESSIONS</p>
              {activityLoading && <p>Loading activity…</p>}
              {activityError && <p className="form-error" role="alert">{activityError}</p>}
              {!activityLoading && !activityError && !title.entryId && <p>Save this title to your library to view activity.</p>}
              {activity && (
                <div className="title-activity-list">
                  {activity.statusHistory.map((item) => (
                    <div className="title-activity-item" key={`status-${item.id}`}>
                      <strong>{item.previous_status
                        ? `${STATUS_LABELS[normalizeMediaStatus(item.previous_status)]} → ${STATUS_LABELS[normalizeMediaStatus(item.new_status)]}`
                        : `Added as ${STATUS_LABELS[normalizeMediaStatus(item.new_status)]}`}</strong>
                      <time dateTime={item.changed_at}>{new Date(item.changed_at).toLocaleString()}</time>
                      {item.reason && <p>{item.reason}</p>}
                    </div>
                  ))}
                  {activity.sessions.map((session) => (
                    <div className="title-activity-item" key={`session-${session.id}`}>
                      <strong>{session.session_type === "rewatch" ? "Rewatch session" : "Viewing session"}</strong>
                      <time dateTime={session.started_at}>
                        {session.completed_at
                          ? `Completed ${new Date(session.completed_at).toLocaleDateString()}`
                          : `Started ${new Date(session.started_at).toLocaleDateString()} · in progress`}
                      </time>
                      {session.watched_on && <p>Watched date: {formatWatchedDate(session.watched_on, session.watched_date_precision as ReelTitle["watchedDatePrecision"])}</p>}
                    </div>
                  ))}
                  {!activity.statusHistory.length && !activity.sessions.length && <p>No activity recorded yet.</p>}
                </div>
              )}
            </article>
          </>
        )}
      </section>
    </>
  );
}

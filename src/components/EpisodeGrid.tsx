"use client";

import { useMemo, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import type { EpisodeProgress } from "@/lib/types";

type Episode = EpisodeProgress & {
  title: string;
};

export default function EpisodeGrid({
  entryId,
  episodes,
}: {
  entryId: string;
  episodes: Episode[];
}) {
  const [items, setItems] = useState(episodes);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const watchedCount = useMemo(() => items.filter((item) => item.watched).length, [items]);

  const persist = async (next: Episode[]) => {
    if (saving) return;
    const previous = items;
    setItems(next);
    setSaving(true);
    setError("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to save episode progress.");
      const percent = next.length
        ? Math.round((next.filter((item) => item.watched).length / next.length) * 100)
        : 0;
      const status = percent === 100 ? "watched" : percent > 0 ? "watching" : "watchlist";
      const response = await fetch(`/api/entries/${entryId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          episode_progress: next.map(({ season, episode, watched }) => ({ season, episode, watched })),
          progress: { percent },
          status,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not save episode progress.");
    } catch (reason) {
      setItems(previous);
      setError(reason instanceof Error ? reason.message : "Could not save episode progress.");
    } finally {
      setSaving(false);
    }
  };

  const toggleEpisode = (season: number, episode: number) => {
    void persist(items.map((item) =>
      item.season === season && item.episode === episode
        ? { ...item, watched: !item.watched }
        : item,
    ));
  };
  const markSeason = (season: number) => {
    void persist(items.map((item) => item.season === season ? { ...item, watched: true } : item));
  };
  const markAll = () => {
    void persist(items.map((item) => ({ ...item, watched: watchedCount !== items.length })));
  };
  const seasons = [...new Set(items.map((item) => item.season))];
  return (
    <div>
      <div className="episode-summary glass-panel">
        <div><p className="eyebrow">PROGRESS</p><strong>{watchedCount} / {items.length}</strong><small>episodes watched</small></div>
        <div className="progress-track"><span style={{ width: `${items.length ? (watchedCount / items.length) * 100 : 0}%` }} /></div>
        <button className="secondary-button" onClick={markAll} disabled={saving}>
          {saving ? "Saving…" : watchedCount === items.length ? "Mark all unwatched" : "Mark all watched"}
        </button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {seasons.map((season) => (
        <section className="season-section" key={season}>
          <div className="section-heading"><div><p className="eyebrow">SEASON {season}</p><h2>{items.filter((item) => item.season === season).length} episodes</h2></div><button className="text-button" onClick={() => markSeason(season)} disabled={saving}>Mark season watched</button></div>
          <div className="episode-grid">
            {items.filter((item) => item.season === season).map((item) => (
              <button
                className={`episode-cell ${item.watched ? "watched" : ""}`}
                key={`${item.season}-${item.episode}`}
                onClick={() => toggleEpisode(item.season, item.episode)}
                disabled={saving}
                aria-pressed={item.watched}
              >
                <span>E{String(item.episode).padStart(2, "0")}</span>
                <small title={item.title}>{item.title}</small>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

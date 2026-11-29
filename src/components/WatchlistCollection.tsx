"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import LiquidTabs from "@/components/LiquidTabs";
import RankedTitleGrid from "@/components/RankedTitleGrid";
import type { ReelTitle } from "@/lib/types";
import { MEDIA_STATUSES, STATUS_LABELS, type MediaStatus } from "@/lib/status";
import { createBrowserSupabase } from "@/lib/supabase-browser";

type WatchlistFilter = "All" | "Movies" | "Series" | "Favorites";
type WatchlistSort = "queue" | "rating" | "year" | "runtime";

export default function WatchlistCollection({ titles }: { titles: ReelTitle[] }) {
  const [filter, setFilter] = useState<WatchlistFilter>("All");
  const [sort, setSort] = useState<WatchlistSort>("queue");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [targetStatus, setTargetStatus] = useState<MediaStatus>("queued");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [undoChanges, setUndoChanges] = useState<Array<{ entryId: string; status: MediaStatus }>>([]);
  const router = useRouter();

  const visibleTitles = useMemo(() => {
    const filtered = titles.filter((title) => {
      if (filter === "Movies") return title.type === "movie";
      if (filter === "Series") return ["series", "miniseries", "anime"].includes(title.type);
      if (filter === "Favorites") return title.isFavorite;
      return true;
    });
    return filtered.sort((a, b) => {
      if (sort === "rating") return b.rating - a.rating;
      if (sort === "year") return b.year - a.year || a.title.localeCompare(b.title);
      if (sort === "runtime") return (a.runtime ?? Number.MAX_SAFE_INTEGER) - (b.runtime ?? Number.MAX_SAFE_INTEGER);
      return (a.queueRank ?? Number.MAX_SAFE_INTEGER) - (b.queueRank ?? Number.MAX_SAFE_INTEGER)
        || (Date.parse(b.addedAt ?? "") || 0) - (Date.parse(a.addedAt ?? "") || 0)
        || a.title.localeCompare(b.title);
    });
  }, [filter, sort, titles]);

  const toggleSelected = (titleId: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(titleId)) next.delete(titleId);
      else next.add(titleId);
      return next;
    });
  };

  const changeSelectedStatus = async () => {
    const selected = visibleTitles.filter((title) => selectedIds.has(title.id) && title.entryId);
    if (!selected.length) {
      setError("The selected titles do not have saved library entries.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to update title statuses.");
      const response = await fetch("/api/entries/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entryIds: selected.map((title) => title.entryId),
          status: targetStatus,
          reason: reason.trim() || undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not update selected titles.");
      setUndoChanges(selected.flatMap((title) => title.entryId ? [{ entryId: title.entryId, status: title.status }] : []));
      setSelectedIds(new Set());
      setReason("");
      setNotice(`${Number(payload.updated) || selected.length} titles updated.`);
      router.refresh();
    } catch (reasonValue) {
      setError(reasonValue instanceof Error ? reasonValue.message : "Could not update selected titles.");
    } finally {
      setSaving(false);
    }
  };

  const undoLastBulkChange = async () => {
    if (!undoChanges.length) return;
    setSaving(true);
    setError("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to undo this change.");
      const results = await Promise.all(undoChanges.map(({ entryId, status }) =>
        fetch(`/api/entries/${entryId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }),
      ));
      const failed = results.find((result) => !result.ok);
      if (failed) {
        const payload = await failed.json();
        throw new Error(payload.error ?? "Could not undo every status change.");
      }
      setUndoChanges([]);
      setNotice("Bulk status change undone.");
      router.refresh();
    } catch (reasonValue) {
      setError(reasonValue instanceof Error ? reasonValue.message : "Could not undo the bulk change.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="filter-bar glass-panel">
        <LiquidTabs
          id="watchlist-filter"
          items={["All", "Movies", "Series", "Favorites"]}
          initial="All"
          onChange={(item) => {
            setFilter(item as WatchlistFilter);
            setSelectedIds(new Set());
          }}
        />
        <label className="watchlist-sort">Sort by
          <select aria-label="Sort watchlist" value={sort} onChange={(event) => setSort(event.target.value as WatchlistSort)}>
            <option value="queue">Queue rank</option>
            <option value="rating">Rating</option>
            <option value="year">Release year</option>
            <option value="runtime">Runtime</option>
          </select>
        </label>
      </div>
      {visibleTitles.length > 0 && (
        <section className="bulk-status-toolbar glass-panel" aria-label="Bulk title status actions">
          <div className="bulk-status-heading">
            <div>
              <p className="eyebrow">BULK ACTION</p>
              <strong>{selectedIds.size} selected</strong>
            </div>
            <button type="button" className="text-button" onClick={() => setSelectedIds(
              selectedIds.size === visibleTitles.length ? new Set() : new Set(visibleTitles.map((title) => title.id)),
            )}>{selectedIds.size === visibleTitles.length ? "Clear selection" : "Select visible"}</button>
          </div>
          <div className="bulk-status-controls">
            <label>Status
              <select value={targetStatus} onChange={(event) => setTargetStatus(event.target.value as MediaStatus)}>
                {MEDIA_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
              </select>
            </label>
            {(targetStatus === "on_hold" || targetStatus === "dropped") && (
              <label>Optional note
                <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why this title changed status" />
              </label>
            )}
            <button type="button" className="continue-button" disabled={saving || selectedIds.size === 0} onClick={() => void changeSelectedStatus()}>
              {saving ? "Saving..." : `Update ${selectedIds.size} titles`}
            </button>
            {undoChanges.length > 0 && (
              <button type="button" className="secondary-button" disabled={saving} onClick={() => void undoLastBulkChange()}>Undo last bulk change</button>
            )}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="form-success" role="status">{notice}</p>}
        </section>
      )}
      {visibleTitles.length ? (
        <RankedTitleGrid
          key={`${filter}-${sort}-${visibleTitles.map((title) => title.id).join("|")}`}
          titles={visibleTitles}
          rankField="queueRank"
          selectedIds={selectedIds}
          onToggleSelect={toggleSelected}
        />
      ) : (
        <div className="empty-state glass-panel">
          <h2>{titles.length ? "No titles match this filter" : "Your watchlist is ready"}</h2>
          <p>{titles.length ? "Try another tab or add a favorite to this list." : "Press N or use Add title to save your first movie or series."}</p>
        </div>
      )}
    </>
  );
}

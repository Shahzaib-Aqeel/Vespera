"use client";

import { useMemo, useState } from "react";
import LiquidTabs from "@/components/LiquidTabs";
import TitleCard from "@/components/TitleCard";
import type { ReelTitle } from "@/lib/types";

type SortMode = "watched" | "rating" | "title" | "year";

export default function WatchedCollection({ titles }: { titles: ReelTitle[] }) {
  const [yearFilter, setYearFilter] = useState("All time");
  const [sortMode, setSortMode] = useState<SortMode>("watched");
  const years = useMemo(() => [...new Set(
    titles.flatMap((title) => title.watchedDate ? [title.watchedDate.slice(0, 4)] : []),
  )].sort((a, b) => Number(b) - Number(a)), [titles]);
  const filtered = useMemo(() => {
    const result = titles.filter((title) =>
      yearFilter === "All time" || title.watchedDate?.slice(0, 4) === yearFilter,
    );
    return result.sort((a, b) => {
      if (sortMode === "rating") return b.rating - a.rating;
      if (sortMode === "title") return a.title.localeCompare(b.title);
      if (sortMode === "year") return b.year - a.year || a.title.localeCompare(b.title);
      return (Date.parse(b.watchedDate ?? "") || 0) - (Date.parse(a.watchedDate ?? "") || 0);
    });
  }, [titles, yearFilter, sortMode]);

  return (
    <>
      <div className="filter-bar glass-panel watched-filters">
        <LiquidTabs
          id="watched-filter"
          items={["All time", ...years]}
          initial="All time"
          onChange={setYearFilter}
        />
        <select
          aria-label="Sort watched titles"
          value={sortMode}
          onChange={(event) => setSortMode(event.target.value as SortMode)}
        >
          <option value="watched">Watched date</option>
          <option value="rating">Rating</option>
          <option value="title">Title</option>
          <option value="year">Release year</option>
        </select>
      </div>
      <p className="collection-count">{filtered.length} {filtered.length === 1 ? "title" : "titles"}</p>
      <div className="poster-grid">
        {filtered.length ? filtered.map((title) => <TitleCard key={title.id} title={title} />) : (
          <div className="empty-state glass-panel">
            <h2>{titles.length ? "No titles for this year" : "No watched titles yet"}</h2>
            <p>{titles.length
              ? "Choose another year or switch to All time."
              : "Mark a title as watched and it will appear in your diary."}</p>
          </div>
        )}
      </div>
    </>
  );
}

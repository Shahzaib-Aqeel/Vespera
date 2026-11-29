"use client";

import { useMemo, useState } from "react";
import LiquidTabs from "@/components/LiquidTabs";
import RankedTitleGrid from "@/components/RankedTitleGrid";
import type { ReelTitle } from "@/lib/types";

type FavoriteFilter = "All favorites" | "Movies" | "Series" | "Anime";
type SortMode = "rank" | "rating" | "title" | "year";

export default function FavoritesCollection({ titles }: { titles: ReelTitle[] }) {
  const [filter, setFilter] = useState<FavoriteFilter>("All favorites");
  const [sortMode, setSortMode] = useState<SortMode>("rank");
  const filtered = useMemo(() => {
    const matching = titles.filter((title) => {
      if (filter === "Movies") return title.type === "movie";
      if (filter === "Series") return title.type === "series" || title.type === "miniseries";
      if (filter === "Anime") return title.type === "anime";
      return true;
    });
    return matching.sort((a, b) => {
      if (sortMode === "rating") return b.rating - a.rating;
      if (sortMode === "title") return a.title.localeCompare(b.title);
      if (sortMode === "year") return b.year - a.year || a.title.localeCompare(b.title);
      return (a.heartRank ?? Number.MAX_SAFE_INTEGER) - (b.heartRank ?? Number.MAX_SAFE_INTEGER);
    });
  }, [titles, filter, sortMode]);

  return (
    <>
      <div className="filter-bar glass-panel favorites-filters">
        <LiquidTabs
          id="favorites-filter"
          items={["All favorites", "Movies", "Series", "Anime"]}
          initial="All favorites"
          onChange={(item) => setFilter(item as FavoriteFilter)}
        />
        <select
          aria-label="Sort favorite titles"
          value={sortMode}
          onChange={(event) => setSortMode(event.target.value as SortMode)}
        >
          <option value="rank">Heart rank</option>
          <option value="rating">Rating</option>
          <option value="title">Title</option>
          <option value="year">Release year</option>
        </select>
      </div>
      <p className="collection-count">{filtered.length} {filtered.length === 1 ? "favorite" : "favorites"}</p>
      {filtered.length ? (
        <RankedTitleGrid key={filtered.map((title) => title.id).join(":")} titles={filtered} rankField="heartRank" />
      ) : (
        <div className="empty-state glass-panel">
          <h2>{titles.length ? "No matches in this filter" : "No favorites yet"}</h2>
          <p>{titles.length ? "Try another category." : "Heart a title and it will appear here."}</p>
        </div>
      )}
    </>
  );
}

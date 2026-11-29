"use client";

import { Search } from "lucide-react";

export default function LibrarySearch() {
  return (
    <form action="/search" method="get" className="search-box">
      <Search size={18} aria-hidden="true" />
      <input name="q" placeholder="Search titles, notes, quotes..." aria-label="Search titles and journal text" data-library-search required />
      <kbd>⌘ K</kbd>
      <button type="submit" className="search-submit" aria-label="Search titles and journal text"><Search size={16} /></button>
    </form>
  );
}

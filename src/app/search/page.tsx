import AppShell from "@/components/AppShell";
import TitleCard from "@/components/TitleCard";
import { getLibrary } from "@/lib/library";

export const instant = false;

export default async function LibrarySearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; title?: string; date?: string; type?: string; mood?: string; tag?: string; spoiler?: string }>;
}) {
  const { q = "", title = "", date = "", type = "", mood = "", tag = "", spoiler = "" } = await searchParams;
  const query = q.trim().toLocaleLowerCase();
  const library = await getLibrary();
  const results = library.filter((item) => {
    const textMatches = !query || [
        item.title,
        item.originalTitle,
        item.synopsis,
        item.notes,
        item.randomThoughts,
        item.favoriteThoughts,
        item.spoilerNotes,
        ...(item.favoriteQuotes ?? []),
        ...(item.favoriteScenes ?? []),
        ...(item.favoriteCharacters ?? []),
        ...(item.highlights ?? []),
        ...(item.lowlights ?? []),
        ...item.genres,
        ...(item.countries ?? []),
        ...(item.languages ?? []),
        ...item.tags,
        ...(item.moods ?? []),
        ...(item.directors ?? []),
        ...(item.cast ?? []).map((person) => person.name),
      ].some((value) => value?.toLocaleLowerCase().includes(query));
    const titleMatches = !title || item.title === title;
    const dateMatches = !date || item.watchedDate?.startsWith(date) || item.addedAt?.startsWith(date);
    const typeMatches = !type || item.type === type;
    const moodMatches = !mood || item.moods?.includes(mood);
    const tagMatches = !tag || item.tags.includes(tag);
    const hasSpoiler = Boolean(item.spoilerNotes?.trim());
    const spoilerMatches = !spoiler || (spoiler === "yes" ? hasSpoiler : !hasSpoiler);
    return textMatches && titleMatches && dateMatches && typeMatches && moodMatches && tagMatches && spoilerMatches;
  });
  const titles = [...new Set(library.map((item) => item.title))].sort((a, b) => a.localeCompare(b));
  const moods = [...new Set(library.flatMap((item) => item.moods ?? []))].sort((a, b) => a.localeCompare(b));
  const tags = [...new Set(library.flatMap((item) => item.tags))].sort((a, b) => a.localeCompare(b));
  const hasFilters = Boolean(q || title || date || type || mood || tag || spoiler);

  return (
    <AppShell title="Search your journal" eyebrow="VESPERA · NOTES, REVIEWS & HIGHLIGHTS">
      <form className="journal-search-filters glass-panel" action="/search" method="get">
        <label>Journal text<input name="q" defaultValue={q} placeholder="Thoughts, quotes, notes, highlights..." /></label>
        <label>Title<select name="title" defaultValue={title}><option value="">All titles</option>{titles.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <label>Date<input type="month" name="date" defaultValue={date} /></label>
        <label>Type<select name="type" defaultValue={type}><option value="">All types</option>{["movie", "series", "miniseries", "anime", "documentary", "short", "special", "other"].map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <label>Mood<select name="mood" defaultValue={mood}><option value="">All moods</option>{moods.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <label>Tag<select name="tag" defaultValue={tag}><option value="">All tags</option>{tags.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <label>Spoilers<select name="spoiler" defaultValue={spoiler}><option value="">Any</option><option value="yes">Contains spoilers</option><option value="no">No spoiler notes</option></select></label>
        <button type="submit" className="continue-button">Search</button>
        {hasFilters && <a className="secondary-button" href="/search">Clear filters</a>}
      </form>
      {hasFilters && <p className="search-results-count">{results.length} {results.length === 1 ? "match" : "matches"}</p>}
      {results.length ? (
        <div className="poster-grid">{results.map((title) => <TitleCard key={title.id} title={title} />)}</div>
      ) : (
        <div className="empty-state glass-panel">
          <h2>{hasFilters ? "No journal entries found" : "Search your journal"}</h2>
          <p>{hasFilters ? "Try a different search term or adjust your filters." : "Search across thoughts, notes, reviews, quotes, scenes, and highlights."}</p>
        </div>
      )}
    </AppShell>
  );
}

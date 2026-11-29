"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import EntryPersonalFields from "@/components/EntryPersonalFields";
import type { ReelTitle } from "@/lib/types";
import {
  BarChart3,
  Archive,
  BookOpenText,
  Check,
  Heart,
  House,
  List,
  Play,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";

const nav = [
  { href: "/", label: "Home", icon: House },
  { href: "/watchlist", label: "Watchlist", icon: List },
  { href: "/watching", label: "Watching", icon: Play },
  { href: "/watched", label: "Watched", icon: Check },
  { href: "/favorites", label: "Favorites", icon: Heart },
  { href: "/close-to-my-heart", label: "Close to My Heart", icon: Heart },
  { href: "/archive", label: "Archive", icon: Archive },
  { href: "/discover", label: "Discover", icon: Sparkles },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/journal", label: "Journal", icon: BookOpenText },
];

function optionalFormText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" && value.trim() ? value : undefined;
}

export default function AppShell({
  children,
  title,
  eyebrow,
  actions,
}: {
  children: ReactNode;
  title?: string;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  const pathname = usePathname();
  const [addOpen, setAddOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Array<{ id: number; title: string; year: string; poster: string | null; mediaType?: string }>>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [manualMode, setManualMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [tmdbDraft, setTmdbDraft] = useState<Record<string, unknown> | null>(null);
  const [entryStatus, setEntryStatus] = useState<ReelTitle["status"]>("watchlist");

  const openAdd = () => {
    setQuery("");
    setResults([]);
    setSearchError("");
    setSearching(false);
    setTmdbDraft(null);
    setManualMode(false);
    setEntryStatus("watchlist");
    setAddOpen(true);
  };
  const closeAdd = () => {
    setAddOpen(false);
    setQuery("");
    setResults([]);
    setSearchError("");
    setSearching(false);
    setTmdbDraft(null);
    setManualMode(false);
    setEntryStatus("watchlist");
  };
  const updateSearchQuery = (value: string) => {
    setQuery(value);
    setResults([]);
    setSearchError("");
    setSearching(Boolean(value.trim()));
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        const searchInput = document.querySelector<HTMLInputElement>("[data-library-search]");
        if (searchInput) {
          event.preventDefault();
          searchInput.focus();
        }
        return;
      }
      if (event.key.toLowerCase() === "n" && !event.metaKey && !event.ctrlKey) {
        if (isTyping) return;
        event.preventDefault();
        openAdd();
      }
      if (event.key === "Escape") {
        closeAdd();
      }
    };
    const onOpenAdd = () => {
      openAdd();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("vespera:open-add-title", onOpenAdd);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("vespera:open-add-title", onOpenAdd);
    };
  }, []);

  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Search is temporarily unavailable");
        setResults(Array.isArray(payload.results) ? payload.results : []);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setResults([]);
        setSearchError(error instanceof Error ? error.message : "Search is temporarily unavailable");
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 260);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  const saveManual = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const supabase = createBrowserSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const response = await fetch("/api/titles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: form.get("title"),
          originalTitle: optionalFormText(form, "originalTitle"),
          type: form.get("type"),
          status: form.get("status"),
          statusReason: optionalFormText(form, "statusReason"),
          releaseDate: optionalFormText(form, "releaseDate"),
          runtimeMinutes: optionalFormText(form, "runtimeMinutes"),
          originCountries: String(form.get("countries") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          genres: String(form.get("genres") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          rating: optionalFormText(form, "rating"),
          priority: optionalFormText(form, "priority"),
          expectations: optionalFormText(form, "expectations"),
          finishedAt: optionalFormText(form, "finishedAt"),
          watchedDatePrecision: optionalFormText(form, "watchedDatePrecision"),
          watchedLanguage: optionalFormText(form, "watchedLanguage"),
          startedAt: optionalFormText(form, "startedAt"),
          watchedWith: String(form.get("watchedWith") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          recommendedBy: optionalFormText(form, "recommendedBy"),
          recommendedWhy: optionalFormText(form, "recommendedWhy"),
          whyIWantToWatch: optionalFormText(form, "why"),
          posterUrl: optionalFormText(form, "posterUrl"),
          synopsis: optionalFormText(form, "synopsis"),
          watchedWhere: optionalFormText(form, "watchedWhere"),
          watchedFormat: optionalFormText(form, "watchedFormat"),
          moods: String(form.get("moods") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          tags: String(form.get("tags") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          highlights: String(form.get("highlights") ?? "").split("\n").map((value) => value.trim()).filter(Boolean),
          lowlights: String(form.get("lowlights") ?? "").split("\n").map((value) => value.trim()).filter(Boolean),
          favoriteThoughts: optionalFormText(form, "favoriteThoughts"),
          randomThoughts: optionalFormText(form, "randomThoughts"),
          spoilerNotes: optionalFormText(form, "spoilerNotes"),
          notes: optionalFormText(form, "notes"),
          isFavorite: form.get("isFavorite") === "on",
          closeToHeart: form.get("closeToHeart") === "on",
          closeToHeartReason: optionalFormText(form, "closeToHeartReason"),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not save title");
      setToast(`${form.get("title")} added to ${form.get("status")}`);
      closeAdd();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not save title");
    } finally {
      setSaving(false);
    }
  };

  const addTmdbTitle = async (result: { id: number; title: string; mediaType?: string }) => {
    setSaving(true);
    try {
      const detailsResponse = await fetch(`/api/title/${result.id}?type=${result.mediaType === "tv" ? "tv" : "movie"}`);
      const details = await detailsResponse.json();
      if (!detailsResponse.ok) throw new Error(details.error ?? "Could not load TMDB title");
      setTmdbDraft({
        tmdbId: result.id,
        title: details.title ?? details.name ?? result.title,
        originalTitle: details.original_title ?? details.original_name,
        type: result.mediaType === "tv" ? "series" : "movie",
        releaseDate: details.release_date ?? details.first_air_date,
        releaseStatus: details.status?.toLowerCase(),
        runtimeMinutes: details.runtime ?? details.episode_run_time?.[0],
        originalLanguage: details.original_language,
        spokenLanguages: details.spoken_languages?.map((item: { english_name?: string; name?: string }) =>
          item.english_name ?? item.name,
        ).filter(Boolean) ?? [],
        directors: details.credits?.crew?.filter((person: { job?: string }) => person.job === "Director")
          .map((person: { name: string }) => person.name) ?? [],
        cast: details.credits?.cast?.slice(0, 10).map((person: { name: string; character?: string }) => ({
          name: person.name,
          character: person.character,
        })) ?? [],
        originCountries: (details.production_countries ?? details.origin_country)?.map((item: unknown) =>
          typeof item === "string" ? item : (item as { name: string }).name,
        ) ?? [],
        genres: details.genres?.map((item: { name: string }) => item.name) ?? [],
        posterUrl: details.poster_path ? `https://image.tmdb.org/t/p/w500${details.poster_path}` : undefined,
        backdropUrl: details.backdrop_path ? `https://image.tmdb.org/t/p/original${details.backdrop_path}` : undefined,
        synopsis: details.overview ?? "",
        trailerUrl: details.videos?.results?.[0]?.key
        ? `https://www.youtube.com/watch?v=${details.videos.results[0].key}`
        : undefined,
      });
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not add title");
    } finally {
      setSaving(false);
    }
  };

  const saveTmdbTitle = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!tmdbDraft) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const supabase = createBrowserSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const response = await fetch("/api/titles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...tmdbDraft,
          status: form.get("status"),
          statusReason: optionalFormText(form, "statusReason"),
          priority: optionalFormText(form, "priority"),
          isFavorite: form.get("isFavorite") === "on",
          rating: optionalFormText(form, "rating"),
          expectations: optionalFormText(form, "expectations"),
          finishedAt: optionalFormText(form, "finishedAt"),
          watchedDatePrecision: optionalFormText(form, "watchedDatePrecision"),
          watchedLanguage: optionalFormText(form, "watchedLanguage"),
          startedAt: optionalFormText(form, "startedAt"),
          watchedWhere: optionalFormText(form, "watchedWhere"),
          watchedFormat: optionalFormText(form, "watchedFormat"),
          watchedWith: String(form.get("watchedWith") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          recommendedBy: optionalFormText(form, "recommendedBy"),
          recommendedWhy: optionalFormText(form, "recommendedWhy"),
          whyIWantToWatch: optionalFormText(form, "why"),
          moods: String(form.get("moods") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          tags: String(form.get("tags") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          highlights: String(form.get("highlights") ?? "").split("\n").map((value) => value.trim()).filter(Boolean),
          favoriteThoughts: optionalFormText(form, "favoriteThoughts"),
          randomThoughts: optionalFormText(form, "randomThoughts"),
          lowlights: String(form.get("lowlights") ?? "").split("\n").map((value) => value.trim()).filter(Boolean),
          spoilerNotes: optionalFormText(form, "spoilerNotes"),
          notes: optionalFormText(form, "notes"),
          closeToHeart: form.get("closeToHeart") === "on",
          closeToHeartReason: optionalFormText(form, "closeToHeartReason"),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not save title");
      setToast(`${tmdbDraft.title} added to ${form.get("status")}`);
      setTmdbDraft(null);
      closeAdd();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not add title");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app-shell advanced-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />
      <div className="ambient ambient-four" />

      <aside className="side-dock advanced-dock" aria-label="Main navigation">
        <Link className="brand-mark" href="/" aria-label="Vespera home">V</Link>
        <nav>
          {nav.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                className={`dock-item ${active ? "active" : ""}`}
                href={item.href}
                title={item.label}
              >
                {active && <span className="nav-active-glass" />}
                <Icon size={19} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <Link className="dock-avatar" href="/settings" aria-label="Open settings">SB</Link>
      </aside>

      <main className="dashboard advanced-dashboard">
        {(title || actions) && (
          <header className="topbar advanced-topbar">
            <div>
              {eyebrow && <p className="eyebrow">{eyebrow}</p>}
              {title && <h1>{title}</h1>}
            </div>
            <div className="topbar-actions">
              {actions}
              <button className="add-button" onClick={openAdd}>
                <Plus size={18} />
                <span>Add title</span>
              </button>
            </div>
          </header>
        )}
        {children}
      </main>

      <nav className="mobile-dock advanced-mobile-dock" aria-label="Mobile navigation">
        {nav.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "active" : ""}
            >
              {pathname === item.href && <span className="nav-active-glass" />}
              <Icon size={19} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {addOpen && (
        <div className="modal-backdrop" onMouseDown={closeAdd}>
          <section
            className={`add-modal glass-panel ${tmdbDraft || manualMode ? "add-modal-editor" : "add-modal-search"}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading add-modal-heading">
              <div>
                <p className="eyebrow">{tmdbDraft ? "PERSONALIZE YOUR ENTRY" : manualMode ? "MANUAL ENTRY" : "ADD TO VESPERA"}</p>
                <h2 id="add-modal-title">{tmdbDraft ? "Make it yours" : manualMode ? "Add a title manually" : "Find your next story"}</h2>
                <p className="add-modal-subtitle">
                  {tmdbDraft
                    ? "Choose where it belongs and add the details you want to remember."
                    : manualMode
                      ? "No catalog match? Create a title and keep it in your library."
                      : "Search the catalog or create a title yourself."}
                </p>
              </div>
              <button type="button" className="icon-button" onClick={closeAdd} aria-label="Close add title">
                <X size={18} />
              </button>
            </div>
            {tmdbDraft ? (
              <form className="manual-form entry-detail-form" onSubmit={saveTmdbTitle}>
                <div className="tmdb-entry-preview">
                  {typeof tmdbDraft.posterUrl === "string" && <img src={tmdbDraft.posterUrl} alt="" />}
                  <div>
                    <p className="eyebrow">{String(tmdbDraft.type).toUpperCase()} · {String(tmdbDraft.releaseDate ?? "").slice(0, 4) || "Unknown year"}</p>
                    <h3>{String(tmdbDraft.title)}</h3>
                    <p>{Array.isArray(tmdbDraft.genres) ? tmdbDraft.genres.join(" · ") : ""}</p>
                  </div>
                </div>
                <EntryPersonalFields status={entryStatus} onStatusChange={setEntryStatus} />
                <div className="manual-actions">
                  <button type="button" className="secondary-button" onClick={() => setTmdbDraft(null)}>Back</button>
                  <button type="submit" className="continue-button" disabled={saving}>{saving ? "Saving..." : "Save to library"}</button>
                </div>
              </form>
            ) : manualMode ? (
              <form className="manual-form entry-detail-form" onSubmit={saveManual}>
                <section className="manual-title-section">
                  <p className="entry-section-label">Title information</p>
                  <div className="form-grid">
                    <label className="span-2">Title *<input name="title" required defaultValue={query} autoFocus /></label>
                    <label>Type<select name="type" defaultValue="movie"><option value="movie">Movie</option><option value="series">Series</option><option value="miniseries">Miniseries</option><option value="anime">Anime</option><option value="documentary">Documentary</option><option value="short">Short</option><option value="special">Special</option><option value="other">Other</option></select></label>
                    <label>Original title<input name="originalTitle" /></label>
                    <label>Release date<input name="releaseDate" type="date" /></label>
                    <label>Runtime / episode length<input name="runtimeMinutes" type="number" min="1" /></label>
                    <label>Poster URL<input name="posterUrl" type="url" placeholder="https://..." /></label>
                    <label>Countries<input name="countries" placeholder="Japan, South Korea" /></label>
                    <label>Genres<input name="genres" placeholder="Drama, Thriller" /></label>
                    <label className="span-2">Synopsis<textarea name="synopsis" rows={3} /></label>
                  </div>
                </section>
                <EntryPersonalFields status={entryStatus} onStatusChange={setEntryStatus} />
                <div className="manual-actions">
                  <button type="button" className="secondary-button" onClick={() => setManualMode(false)}>Back to search</button>
                  <button type="submit" className="continue-button" disabled={saving}>{saving ? "Saving..." : "Save to library"}</button>
                </div>
              </form>
            ) : (
              <div className="add-search-content">
                <label className="quick-search">
                  <Search size={19} />
                  <input
                    autoFocus
                    value={query}
                    onChange={(event) => updateSearchQuery(event.target.value)}
                    aria-label="Search movies and series"
                    placeholder="Search movies, series, anime..."
                  />
                </label>
                <div className="search-results" aria-live="polite">
                  {searching && <p className="search-empty-state">Searching the catalog…</p>}
                  {!searching && searchError && <p className="search-empty-state search-error">{searchError}</p>}
                  {!searching && !searchError && !query.trim() && (
                    <p className="search-empty-state">Search for a title to see posters, release years, and movie or series matches.</p>
                  )}
                  {!searching && !searchError && query.trim() && results.length === 0 && (
                    <p className="search-empty-state">No catalog matches yet. You can still add “{query}” manually below.</p>
                  )}
                  {!searching && !searchError && results.map((result) => (
                    <button key={result.id} type="button" onClick={() => addTmdbTitle(result)} disabled={saving}>
                      {result.poster ? <img src={result.poster} alt="" /> : <span className="poster-placeholder" />}
                      <span>
                        <strong>{result.title}</strong>
                        <small>{result.year || "Unknown year"} · {result.mediaType === "tv" ? "Series" : "Title"}</small>
                      </span>
                      <Plus size={18} />
                    </button>
                  ))}
                  <button className="manual-search-option" type="button" onClick={() => setManualMode(true)}>
                    <span className="manual-search-icon"><Plus size={18} /></span>
                    <span>
                      <strong>{query.trim() ? `Add “${query}” manually` : "Add a title manually"}</strong>
                      <small>Enter the details yourself — no catalog match needed</small>
                    </span>
                    <span className="manual-search-action">Manual entry</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
      {toast && (
        <button className="app-toast" onClick={() => setToast("")} role="status">
          <span>✓</span>{toast}<small>Undo</small>
        </button>
      )}
    </div>
  );
}

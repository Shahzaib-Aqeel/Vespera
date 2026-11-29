import { Suspense } from "react";
import { ArrowUpRight, CalendarDays, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import TitleCard from "@/components/TitleCard";
import TonightPick from "@/components/TonightPick";
import OpenAddTitleButton from "@/components/OpenAddTitleButton";
import LibrarySearch from "@/components/LibrarySearch";
import { getHomeLibrary } from "@/lib/library";
import DashboardLayout, { type DashboardWidget } from "@/components/DashboardLayout";
import { createServerSupabase } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase";
import { getAvailableRecapYear } from "@/lib/yearly-recap";

export const instant = false;

export default function HomePage() {
  return (
    <AppShell
      title="Good evening"
      eyebrow="VESPERA · YOUR PERSONAL WATCH JOURNAL"
      actions={<LibrarySearch />}
    >
      <Suspense fallback={<div className="dashboard-loading" role="status">Loading your library…</div>}>
        <HomeDashboard />
      </Suspense>
    </AppShell>
  );
}

async function HomeDashboard() {
  const entries = await getHomeLibrary();
  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  let sessions: Array<{
    entry_id: string;
    session_type: string;
    started_at: string;
    completed_at: string | null;
    watched_on: string | null;
  }> = [];
  let yearlyTitleGoal = 0;
  let yearlyHourGoal = 0;
  let preferences: { order: string[]; visible: string[] } | null = null;
  if (userData.user && supabaseAdmin) {
    const [sessionsResult, goalResult, settingsResult] = await Promise.all([
      supabaseAdmin
        .from("watch_sessions")
        .select("entry_id, session_type, started_at, completed_at, watched_on")
        .eq("user_id", userData.user.id)
        .order("started_at", { ascending: false }),
      supabaseAdmin
        .from("goals")
        .select("target_titles, target_hours")
        .eq("user_id", userData.user.id)
        .eq("year", new Date().getFullYear())
        .maybeSingle(),
      supabaseAdmin
        .from("settings")
        .select("data")
        .eq("user_id", userData.user.id)
        .maybeSingle(),
    ]);
    if (sessionsResult.error) throw new Error(`Could not load dashboard sessions: ${sessionsResult.error.message}`);
    if (goalResult.error) throw new Error(`Could not load dashboard goals: ${goalResult.error.message}`);
    if (settingsResult.error) throw new Error(`Could not load dashboard preferences: ${settingsResult.error.message}`);
    sessions = (sessionsResult.data ?? []) as typeof sessions;
    yearlyTitleGoal = Number(goalResult.data?.target_titles ?? 0);
    yearlyHourGoal = Number(goalResult.data?.target_hours ?? 0);
    const saved = settingsResult.data?.data?.dashboard;
    if (saved && Array.isArray(saved.order) && Array.isArray(saved.visible)) {
      preferences = {
        order: saved.order.filter((value: unknown): value is string => typeof value === "string"),
        visible: saved.visible.filter((value: unknown): value is string => typeof value === "string"),
      };
    }
  }
  const watching = entries.find((entry) => entry.status === "watching" || entry.status === "rewatching");
  const nextEpisode = watching?.episodeProgress?.find((episode) => !episode.watched);
  const watchlist = entries.filter((entry) => ["want_to_watch", "watchlist", "queued"].includes(entry.status));
  const favorites = entries.filter((entry) => entry.isFavorite).sort((a, b) => (a.heartRank ?? Infinity) - (b.heartRank ?? Infinity));
  const closeToHeart = entries.filter((entry) => entry.closeToHeart);
  const currentYear = String(new Date().getFullYear());
  const recapYear = getAvailableRecapYear();
  const recapSessions = recapYear
    ? sessions.filter((session) => {
      const sessionDate = session.watched_on ?? session.completed_at ?? "";
      return session.completed_at && sessionDate.startsWith(recapYear);
    })
    : [];
  const completedThisYear = sessions.filter((session) =>
    session.completed_at && (session.watched_on?.startsWith(currentYear) || session.completed_at.startsWith(currentYear)),
  );
  const watchedEpisodes = entries.reduce((total, entry) =>
    total + (entry.episodeProgress?.filter((episode) => episode.watched).length ?? 0), 0);
  const titleByEntryId = new Map(entries.flatMap((entry) => entry.entryId ? [[entry.entryId, entry] as const] : []));
  const movieRuntimeMinutes = sessions.filter((session) => session.completed_at).reduce((total, session) => {
    const title = titleByEntryId.get(session.entry_id);
    return total + (title?.type === "movie" ? title.runtime ?? 0 : 0);
  }, 0);
  const episodeRuntimeMinutes = entries.reduce((total, title) =>
    total + (["series", "miniseries", "anime"].includes(title.type) && title.runtime
      ? title.runtime * (title.episodeProgress?.filter((episode) => episode.watched).length ?? 0)
      : 0), 0);
  const knownWatchHours = Math.round((movieRuntimeMinutes + episodeRuntimeMinutes) / 60);
  const rated = entries.filter((entry) => entry.rating > 0);
  const averageRating = rated.length
    ? rated.reduce((total, entry) => total + entry.rating, 0) / rated.length
    : 0;
  const recentAdditions = [...entries].sort((a, b) => Date.parse(b.addedAt ?? "") - Date.parse(a.addedAt ?? "")).slice(0, 6);
  const recentSessions = sessions.filter((session) => session.completed_at).slice(0, 6);
  const recentJournal = entries
    .filter((entry) => entry.favoriteThoughts || entry.notes || entry.randomThoughts)
    .sort((a, b) => Date.parse(b.watchedDate ?? b.addedAt ?? "") - Date.parse(a.watchedDate ?? a.addedAt ?? ""))
    .slice(0, 4);
  const recentQuotes = entries.flatMap((title) => (title.favoriteQuotes ?? []).map((quote) => ({
    title,
    quote,
  }))).slice(0, 4);
  const now = new Date().getTime();
  const upcomingReleases = entries
    .filter((title) => title.releaseDate && Date.parse(title.releaseDate) > now)
    .sort((a, b) => Date.parse(a.releaseDate ?? "") - Date.parse(b.releaseDate ?? ""))
    .slice(0, 6);
  const yearProgress = yearlyTitleGoal ? Math.min(100, Math.round((completedThisYear.length / yearlyTitleGoal) * 100)) : 0;

  const widgets: DashboardWidget[] = [
    {
      id: "overview",
      label: "Library overview",
      content: (
        <section className="dashboard-stats">
          <article className="glass-panel"><p>MOVIES</p><strong>{entries.filter((entry) => entry.type === "movie").length}</strong></article>
          <article className="glass-panel"><p>SERIES</p><strong>{entries.filter((entry) => ["series", "miniseries", "anime"].includes(entry.type)).length}</strong></article>
          <article className="glass-panel"><p>WATCHING</p><strong>{entries.filter((entry) => entry.status === "watching" || entry.status === "rewatching").length}</strong></article>
          <article className="glass-panel"><p>COMPLETED THIS YEAR</p><strong>{completedThisYear.length}</strong></article>
          <article className="glass-panel"><p>EPISODES WATCHED</p><strong>{watchedEpisodes}</strong></article>
          <article className="glass-panel"><p>VIEWING SESSIONS</p><strong>{sessions.length}</strong></article>
          <article className="glass-panel"><p>KNOWN WATCH TIME</p><strong>{knownWatchHours}h</strong></article>
          <article className="glass-panel"><p>AVERAGE RATING</p><strong>{averageRating ? averageRating.toFixed(1) : "—"}</strong></article>
        </section>
      ),
    },
    {
      id: "continue",
      label: "Continue watching",
      content: (
        <section className="hero-grid">
          <article className="hero-card glass-panel">
            {watching?.backdrop
              ? <img className="hero-backdrop" src={watching.backdrop.replace(/\/t\/p\/(?:w1280|original)\//, "/t/p/w780/")} alt="" fetchPriority="high" decoding="async" />
              : <div className="hero-empty-backdrop" />}
            <div className="hero-shade" />
            <div className="hero-content">
              <div className="hero-label"><span /> CONTINUE WATCHING</div>
              <h2>{watching?.title ?? "Ready for a story?"}</h2>
              <p className="episode-title">{nextEpisode
                ? `Next: Season ${nextEpisode.season}, Episode ${nextEpisode.episode}`
                : watching ? `${watching.runtime ?? 0} min runtime · ${watching.progress ?? 0}% complete` : "Add a title or mark it as watching."}</p>
              {watching ? (
                <Link className="continue-button" href={["series", "miniseries", "anime"].includes(watching.type) ? `/title/${watching.id}/episodes` : `/title/${watching.id}`}>
                  <Play size={17} fill="currentColor" /> Continue
                </Link>
              ) : <OpenAddTitleButton />}
            </div>
          </article>
        </section>
      ),
    },
    {
      id: "queue",
      label: "Queue preview",
      content: (
        <section className="content-section">
          <div className="section-heading"><div><p className="eyebrow">UP NEXT</p><h2>Your queue</h2></div><Link className="text-button" href="/watchlist">View all <span>→</span></Link></div>
          {watchlist.length
            ? <div className="poster-row">{watchlist.slice(0, 6).map((title) => <TitleCard key={title.id} title={title} />)}</div>
            : <div className="empty-state glass-panel"><h2>No titles in your queue</h2><p>Use Add title or press N to build your personal library.</p></div>}
        </section>
      ),
    },
    {
      id: "tonight",
      label: "Random pick",
      content: <TonightPick titles={watchlist} />,
    },
    {
      id: "recent-additions",
      label: "Recent additions",
      content: (
        <section className="content-section">
          <div className="section-heading"><div><p className="eyebrow">FRESHLY SAVED</p><h2>Recent additions</h2></div></div>
          <div className="poster-row">{recentAdditions.map((title) => <TitleCard key={title.id} title={title} />)}</div>
        </section>
      ),
    },
    {
      id: "recently-watched",
      label: "Recently watched",
      content: (
        <section className="content-section">
          <div className="section-heading compact"><div><p className="eyebrow">RECENT SESSIONS</p><h2>Recently watched</h2></div><Link className="icon-button" href="/calendar" aria-label="Open calendar"><CalendarDays size={17}/></Link></div>
          {recentSessions.length
            ? <div className="poster-row">{recentSessions.map((session, index) => {
              const title = titleByEntryId.get(session.entry_id);
              return title ? <TitleCard key={`${session.entry_id}-${session.completed_at}-${index}`} title={title} compact /> : null;
            })}</div>
            : <p className="recent-empty">Your completed sessions will appear here.</p>}
        </section>
      ),
    },
    {
      id: "favorites",
      label: "Favorite titles",
      content: (
        <section className="content-section">
          <div className="section-heading"><div><p className="eyebrow">YOUR FAVORITES</p><h2>Favorite titles</h2></div><Link className="text-button" href="/favorites">View all <span>→</span></Link></div>
          {favorites.length ? <div className="poster-row">{favorites.slice(0, 6).map((title) => <TitleCard key={title.id} title={title} />)}</div> : <p className="recent-empty">Favorite titles will show here.</p>}
        </section>
      ),
    },
    {
      id: "close-to-heart",
      label: "Close to My Heart",
      content: (
        <section className="content-section">
          <div className="section-heading"><div><p className="eyebrow">PERSONAL CONNECTIONS</p><h2>Close to My Heart</h2></div><Link className="text-button" href="/close-to-my-heart">View all <span>→</span></Link></div>
          {closeToHeart.length ? <div className="poster-row">{closeToHeart.slice(0, 6).map((title) => <TitleCard key={title.id} title={title} />)}</div> : <p className="recent-empty">Meaningful titles you mark will appear here, separate from ratings and favorites.</p>}
        </section>
      ),
    },
    {
      id: "journal",
      label: "Recent journal thoughts",
      content: (
        <section className="content-section">
          <div className="section-heading"><div><p className="eyebrow">RECENT THOUGHTS</p><h2>Your journal</h2></div><Link className="text-button" href="/journal">Open journal <span>→</span></Link></div>
          {recentJournal.length
            ? <div className="dashboard-thoughts">{recentJournal.map((title) => <article className="glass-panel" key={title.id}><Link href={`/title/${title.id}`}><strong>{title.title}</strong></Link><p>{title.favoriteThoughts ?? title.notes ?? title.randomThoughts}</p></article>)}</div>
            : <p className="recent-empty">Journal thoughts will appear here when you add notes to a title.</p>}
        </section>
      ),
    },
    {
      id: "recent-quotes",
      label: "Recent quotes",
      content: (
        <section className="content-section">
          <div className="section-heading"><div><p className="eyebrow">WORDS TO KEEP</p><h2>Recent quotes</h2></div><Link className="text-button" href="/journal">Open journal <span>→</span></Link></div>
          {recentQuotes.length
            ? <div className="dashboard-thoughts">{recentQuotes.map(({ title, quote }, index) => <article className="glass-panel" key={`${title.id}-${index}`}><Link href={`/title/${title.id}`}><strong>{title.title}</strong></Link><blockquote>{quote}</blockquote></article>)}</div>
            : <p className="recent-empty">Saved quotes will appear here.</p>}
        </section>
      ),
    },
    {
      id: "upcoming-releases",
      label: "Upcoming releases",
      content: (
        <section className="content-section">
          <div className="section-heading"><div><p className="eyebrow">ON YOUR RADAR</p><h2>Upcoming releases</h2></div><Link className="text-button" href="/calendar">Open calendar <span>→</span></Link></div>
          {upcomingReleases.length
            ? <div className="poster-row">{upcomingReleases.map((title) => <TitleCard key={title.id} title={title} />)}</div>
            : <p className="recent-empty">Saved upcoming titles with a future release date will appear here.</p>}
        </section>
      ),
    },
    {
      id: "goals",
      label: recapYear ? "Yearly goal and recap" : "Yearly goal",
      content: (
        <section className={`bottom-grid ${recapYear ? "" : "bottom-grid-goal-only"}`}>
          <article className="goal-card glass-panel">
            <div className="goal-copy"><p className="eyebrow">{currentYear} GOAL</p><h3>{yearlyTitleGoal ? `${completedThisYear.length} / ${yearlyTitleGoal} completions` : "Make time for stories"}</h3><p>{yearlyHourGoal ? `${knownWatchHours} / ${yearlyHourGoal} known hours` : "Set a yearly goal in Settings"}</p><Link className="text-button" href="/settings">Edit goal</Link></div>
            <div className="goal-ring" style={{ "--progress": `${yearProgress}%` } as React.CSSProperties}><div><strong>{yearProgress}%</strong><span>complete</span></div></div>
          </article>
          {recapYear && (
            <Link className="year-recap-promo glass-panel" href={`/review/${recapYear}`}>
              <span className="year-recap-promo-art" aria-hidden="true"><Sparkles size={18} /><strong>{recapYear}</strong></span>
              <span className="eyebrow">YOUR {recapYear} YEARBOOK IS HERE</span>
              <strong className="year-recap-promo-title">A year of stories, remembered.</strong>
              <span className="year-recap-promo-copy">{recapSessions.length} viewing {recapSessions.length === 1 ? "session" : "sessions"} to look back on.</span>
              <span className="year-recap-promo-action">Open your recap <ArrowUpRight size={16} /></span>
            </Link>
          )}
        </section>
      ),
    },
  ];

  return (
    <DashboardLayout widgets={widgets} preferences={preferences} />
  );
}

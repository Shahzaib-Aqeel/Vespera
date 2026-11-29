import AppShell from "@/components/AppShell";
import StatsCharts from "@/components/StatsCharts";
import StatsExtras from "@/components/StatsExtras";
import { getLibrary } from "@/lib/library";
import { watchedDay, watchedMonth, watchedYear } from "@/lib/watched-date";
import { createServerSupabase } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase";

export const instant = false;

function counts(values: string[]) {
  const map = new Map<string, number>();
  values.filter(Boolean).forEach((value) => map.set(value, (map.get(value) ?? 0) + 1));
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function consecutiveStreak(dateKeys: string[], from: Date) {
  const dates = new Set(dateKeys);
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const today = cursor.toISOString().slice(0, 10);
  if (!dates.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

function longestStreak(dateKeys: string[]) {
  const uniqueDates = [...new Set(dateKeys)].sort();
  let longest = 0;
  let current = 0;
  let previous: Date | null = null;
  for (const key of uniqueDates) {
    const date = new Date(`${key}T00:00:00Z`);
    const continues = previous !== null && date.getTime() - previous.getTime() === 86400000;
    current = continues ? current + 1 : 1;
    longest = Math.max(longest, current);
    previous = date;
  }
  return longest;
}

export default async function StatsPage() {
  const library = await getLibrary();
  const watched = library.filter((title) => title.status === "completed");
  const rated = watched.filter((title) => title.rating > 0);
  const ratings = Array.from({ length: 10 }, (_, index) => {
    const star = index + 1;
    return {
      rating: `${star}`,
      count: rated.filter((title) => Math.min(10, Math.max(1, Math.round(title.rating))) === star).length,
    };
  });
  const average = rated.length
    ? rated.reduce((sum, title) => sum + title.rating, 0) / rated.length
    : 0;
  const hours = watched.reduce((sum, title) => sum + (title.runtime ?? 0), 0) / 60;
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const yearWatched = watched.filter((title) => watchedYear(title.watchedDate, title.watchedDatePrecision) === String(currentYear));
  const datedWatched = watched
    .map((title) => ({ title, date: watchedDay(title.watchedDate, title.watchedDatePrecision) }))
    .filter((item): item is { title: (typeof watched)[number]; date: string } => Boolean(item.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  const dayCounts = counts(datedWatched.map(({ date }) => date));
  const busiestDay = dayCounts[0];
  const watchedDates = datedWatched.map(({ date }) => date);
  const streak = consecutiveStreak(watchedDates, currentDate);
  const bestStreak = longestStreak(watchedDates);
  let totalSessionCount = 0;
  const totalEpisodesWatched = library.reduce((total, title) =>
    total + (title.episodeProgress?.filter((episode) => episode.watched).length ?? 0), 0);
  const monthCounts = counts(yearWatched
    .map((title) => watchedMonth(title.watchedDate, title.watchedDatePrecision))
    .filter((month): month is string => Boolean(month)));
  const weekdayCounts = counts(watchedDates.map((date) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }),
  ));
  const oldest = datedWatched[0]?.title;
  const newest = datedWatched[datedWatched.length - 1]?.title;
  const firstLogged = [...library].filter((title) => title.addedAt).sort((a, b) =>
    String(a.addedAt).localeCompare(String(b.addedAt)),
  )[0];
  const rewatching = library.find((title) => title.status === "rewatching");
  let mostRewatchedTitle: (typeof watched)[number] | undefined;
  let rewatchCount = 0;

  const monthly = Array.from({ length: 12 }, (_, index) => {
    const month = new Date(currentYear, index, 1);
    const key = `${currentYear}-${String(index + 1).padStart(2, "0")}`;
    return {
      name: month.toLocaleString("en", { month: "short" }),
      count: yearWatched.filter((title) => watchedMonth(title.watchedDate, title.watchedDatePrecision) === key).length,
    };
  });
  const ratingTimeline = monthly.map((month, index) => {
    const key = `${currentYear}-${String(index + 1).padStart(2, "0")}`;
    const monthRatings = rated.filter((title) => watchedMonth(title.watchedDate, title.watchedDatePrecision) === key);
    return {
      name: month.name,
      rating: monthRatings.length
        ? monthRatings.reduce((sum, title) => sum + title.rating, 0) / monthRatings.length
        : null,
    };
  });
  const genreCounts = counts(watched.flatMap((title) => title.genres));
  const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
  const countryCounts = counts(watched.flatMap((title) => (title.countries ?? []).map((country) =>
    /^[A-Z]{2}$/.test(country) ? countryNames.of(country) ?? country : country,
  )));
  const languageCounts = counts(watched.flatMap((title) => title.languages ?? []));
  const decadeCounts = counts(
    watched
      .filter((title) => title.year > 0)
      .map((title) => `${Math.floor(title.year / 10) * 10}s`),
  ).sort((a, b) => Number.parseInt(a.name, 10) - Number.parseInt(b.name, 10));
  const runtimes = counts(watched.flatMap((title) => {
    if (!title.runtime) return [];
    if (title.runtime < 90) return ["Under 90 min"];
    if (title.runtime < 120) return ["90–119 min"];
    if (title.runtime < 150) return ["120–149 min"];
    return ["150+ min"];
  }));
  const directors = counts(watched.flatMap((title) => title.directors ?? []));
  const actors = counts(watched.flatMap((title) => (title.cast ?? []).slice(0, 10).map((person) => person.name)));
  const queueHours = library
    .filter((title) => ["want_to_watch", "watchlist", "queued"].includes(title.status))
    .reduce((sum, title) => sum + (title.runtime ?? 0), 0) / 60;

  let yearlyTitleGoal = 0;
  let yearlyHourGoal = 0;
  if (supabaseAdmin) {
    const supabase = await createServerSupabase();
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      const { data: sessions, error: sessionsError } = await supabaseAdmin
        .from("watch_sessions")
        .select("entry_id, session_type")
        .eq("user_id", userData.user.id)
        .not("completed_at", "is", null);
      if (sessionsError) throw new Error(`Could not load viewing sessions: ${sessionsError.message}`);
      totalSessionCount = sessions?.length ?? 0;
      const rewatchCounts = new Map<string, number>();
      sessions?.filter((session) => session.session_type === "rewatch").forEach((session) => {
        const entryId = String(session.entry_id);
        rewatchCounts.set(entryId, (rewatchCounts.get(entryId) ?? 0) + 1);
      });
      const mostRewatched = [...rewatchCounts.entries()].sort((a, b) => b[1] - a[1])[0];
      if (mostRewatched) {
        mostRewatchedTitle = watched.find((title) => title.entryId === mostRewatched[0]);
        rewatchCount = mostRewatched[1];
      }
      const { data, error } = await supabaseAdmin
        .from("goals")
        .select("target_titles, target_hours")
        .eq("user_id", userData.user.id)
        .eq("year", currentYear)
        .maybeSingle();
      if (error) throw new Error(`Could not load your goals: ${error.message}`);
      if (data) {
        yearlyTitleGoal = Number(data.target_titles ?? 0);
        yearlyHourGoal = Number(data.target_hours ?? 0);
      }
    }
  }
  const yearHours = yearWatched.reduce((sum, title) => sum + (title.runtime ?? 0), 0) / 60;
  const monthWatched = yearWatched.filter((title) => watchedMonth(title.watchedDate, title.watchedDatePrecision) === `${currentYear}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`).length;
  const monthlyPaceGoal = yearlyTitleGoal ? Math.ceil(yearlyTitleGoal / 12) : 0;

  return (
    <AppShell title="Your year in numbers" eyebrow="STATS · LIVE LIBRARY">
      <section className="stat-cards">
        <article className="stat-card glass-panel"><p>Titles watched</p><strong>{watched.length}</strong><span>in your diary</span></article>
        <article className="stat-card glass-panel"><p>Hours watched</p><strong>{Math.round(hours)}h</strong><span>runtime of completed titles</span></article>
        <article className="stat-card glass-panel"><p>Average rating</p><strong>{average ? average.toFixed(1) : "—"}</strong><span>{rated.length} rated titles</span></article>
        <article className="stat-card glass-panel"><p>Watch streak</p><strong>{streak}d</strong><span>consecutive days logged</span></article>
        <article className="stat-card glass-panel"><p>Viewing sessions</p><strong>{totalSessionCount}</strong><span>completed sessions</span></article>
        <article className="stat-card glass-panel"><p>Episodes tracked</p><strong>{totalEpisodesWatched}</strong><span>marked watched in series</span></article>
      </section>
      <section className="stats-highlights">
        <article className="glass-panel stats-highlight"><span>LONGEST TITLE</span><strong>{[...watched].filter((title) => title.runtime).sort((a, b) => (b.runtime ?? 0) - (a.runtime ?? 0))[0]?.title ?? "—"}</strong><small>{Math.max(0, ...watched.map((title) => title.runtime ?? 0)) || "Runtime unknown"}{watched.some((title) => title.runtime) ? " min" : ""}</small></article>
        <article className="glass-panel stats-highlight"><span>SHORTEST TITLE</span><strong>{[...watched].filter((title) => title.runtime).sort((a, b) => (a.runtime ?? 0) - (b.runtime ?? 0))[0]?.title ?? "—"}</strong><small>{watched.filter((title) => title.runtime).length ? `${Math.min(...watched.filter((title) => title.runtime).map((title) => title.runtime ?? Infinity))} min` : "Runtime unknown"}</small></article>
        <article className="glass-panel stats-highlight"><span>LONGEST STREAK</span><strong>{bestStreak} days</strong><small>Based on your watched dates</small></article>
        <article className="glass-panel stats-highlight"><span>FIRST TITLE LOGGED</span><strong>{firstLogged?.title ?? "—"}</strong><small>{firstLogged?.addedAt ? new Date(firstLogged.addedAt).toLocaleDateString() : "No title dates available"}</small></article>
        <article className="glass-panel stats-highlight"><span>BUSIEST MONTH</span><strong>{monthCounts[0]?.name ? new Date(`${monthCounts[0].name}-01T00:00:00Z`).toLocaleDateString(undefined, { month: "long", year: "numeric", timeZone: "UTC" }) : "—"}</strong><small>{monthCounts[0] ? `${monthCounts[0].count} titles completed` : "Log watched dates to discover this"}</small></article>
        <article className="glass-panel stats-highlight"><span>BUSIEST WEEKDAY</span><strong>{weekdayCounts[0]?.name ?? "—"}</strong><small>{weekdayCounts[0] ? `${weekdayCounts[0].count} titles logged` : "Log watched dates to discover this"}</small></article>
        <article className="glass-panel stats-highlight"><span>MOST REWATCHED</span><strong>{mostRewatchedTitle?.title ?? "—"}</strong><small>{rewatchCount ? `${rewatchCount} rewatch sessions recorded` : "No rewatch sessions yet"}</small></article>
        <article className="glass-panel stats-highlight"><span>QUEUE HOURS LEFT</span><strong>{Math.round(queueHours)}h</strong><small>Known runtime across watchlist titles</small></article>
      </section>

      <section className="stats-highlights">
        <article className="glass-panel stats-highlight"><span>BUSIEST WATCH DAY</span><strong>{busiestDay ? new Date(`${busiestDay.name}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "—"}</strong><small>{busiestDay ? `${busiestDay.count} titles logged` : "Log watched dates to discover this"}</small></article>
        <article className="glass-panel stats-highlight"><span>OLDEST WATCHED</span><strong>{oldest?.title ?? "—"}</strong><small>{oldest?.year || "Release year unknown"}</small></article>
        <article className="glass-panel stats-highlight"><span>NEWEST WATCHED</span><strong>{newest?.title ?? "—"}</strong><small>{newest?.year || "Release year unknown"}</small></article>
        <article className="glass-panel stats-highlight"><span>CURRENTLY REWATCHING</span><strong>{rewatching?.title ?? "—"}</strong><small>{rewatching ? "In your active rewatch queue" : "Mark a title as rewatching to see it here"}</small></article>
      </section>

      {(yearlyTitleGoal > 0 || yearlyHourGoal > 0) && (
        <section className="glass-panel yearly-goal">
          <div className="yearly-goal-heading"><p className="eyebrow">{currentYear} GOALS</p><h2>{yearlyTitleGoal ? `${yearWatched.length} / ${yearlyTitleGoal} titles` : "Title goal not set"}</h2></div>
          {yearlyTitleGoal > 0 && <div className="goal-progress-item"><div className="goal-track"><i style={{ width: `${Math.min(100, (yearWatched.length / yearlyTitleGoal) * 100)}%` }} /></div><span>Monthly pace: {monthWatched} / {monthlyPaceGoal} titles this month</span></div>}
          {yearlyHourGoal > 0 && <div className="goal-progress-item"><div className="goal-track"><i style={{ width: `${Math.min(100, (yearHours / yearlyHourGoal) * 100)}%` }} /></div><span>{Math.round(yearHours)} / {yearlyHourGoal} hours this year</span></div>}
        </section>
      )}

      <StatsExtras watched={watched} year={currentYear} longestStreak={bestStreak} />
      <StatsCharts
        monthly={monthly}
        ratings={ratings}
        genres={genreCounts}
        countries={countryCounts}
        languages={languageCounts}
        decades={decadeCounts}
        runtimes={runtimes}
        directors={directors}
        actors={actors}
        ratingTimeline={ratingTimeline}
      />
      <p className="stats-footnote">{library.length} titles across your library · Viewing analytics use completed titles and saved viewing sessions.</p>
    </AppShell>
  );
}

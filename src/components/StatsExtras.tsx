import { Award, Clapperboard, Flame, Globe2, Star } from "lucide-react";
import type { ReelTitle } from "@/lib/types";
import { watchedDay, watchedMonth, watchedYear } from "@/lib/watched-date";

export default function StatsExtras({
  watched,
  year,
  longestStreak,
}: {
  watched: ReelTitle[];
  year: number;
  longestStreak: number;
}) {
  const activity = new Map<string, { count: number; titles: string[] }>();
  const countries = new Set(watched.flatMap((title) => title.countries ?? []));
  const genres = new Set(watched.flatMap((title) => title.genres));
  watched.forEach((title) => {
    const date = watchedDay(title.watchedDate, title.watchedDatePrecision);
    if (!date?.startsWith(`${year}-`)) return;
    const day = activity.get(date) ?? { count: 0, titles: [] };
    day.count += 1;
    day.titles.push(title.title);
    activity.set(date, day);
  });

  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const historicCountries = new Set(watched
    .filter((title) => {
      const date = watchedMonth(title.watchedDate, title.watchedDatePrecision);
      return date !== null && date < monthPrefix;
    })
    .flatMap((title) => title.countries ?? []));
  const newCountries = [...new Set(watched
    .filter((title) => watchedMonth(title.watchedDate, title.watchedDatePrecision) === monthPrefix)
    .flatMap((title) => title.countries ?? [])
    .filter((country) => !historicCountries.has(country)))];

  const badges = [
    { title: "First feature", description: "Log your first watched title", earned: watched.length >= 1, Icon: Clapperboard },
    { title: "Ten stories", description: "Watch 10 titles", earned: watched.length >= 10, Icon: Star },
    { title: "Century club", description: "Watch 100 titles", earned: watched.length >= 100, Icon: Award },
    { title: "World cinema", description: "Explore 5 origin countries", earned: countries.size >= 5, Icon: Globe2 },
    { title: "Genre hopper", description: "Watch 5 different genres", earned: genres.size >= 5, Icon: Clapperboard },
    { title: "Seven-day streak", description: "Log watches on 7 consecutive days", earned: longestStreak >= 7, Icon: Flame },
  ];

  const yearStart = new Date(Date.UTC(year, 0, 1));
  const dayOffset = (yearStart.getUTCDay() + 6) % 7;
  const yearLength = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const cells = [
    ...Array.from({ length: dayOffset }, (_, index) => ({ key: `offset-${index}`, count: -1, label: "" })),
    ...Array.from({ length: yearLength }, (_, index) => {
      const date = new Date(Date.UTC(year, 0, index + 1)).toISOString().slice(0, 10);
      const day = activity.get(date);
      return {
        key: date,
        count: day?.count ?? 0,
        label: day ? `${date}: ${day.count} · ${day.titles.join(", ")}` : `${date}: no titles logged`,
      };
    }),
  ];

  return (
    <section className="stats-extras">
      <article className="glass-panel activity-heatmap">
        <div className="section-heading">
          <div><p className="eyebrow">YOUR WATCH YEAR</p><h2>{year} activity</h2></div>
          <span className="heatmap-total">{watched.filter((title) => watchedYear(title.watchedDate, title.watchedDatePrecision) === String(year)).length} titles logged</span>
        </div>
        <div className="heatmap-scroll">
          <div className="heatmap-cells" role="img" aria-label={`${year} viewing activity heatmap`}>
            {cells.map((cell) => (
              <span
                className={cell.count < 0 ? "activity-cell empty-cell" : `activity-cell activity-level-${Math.min(4, cell.count)}`}
                key={cell.key}
                title={cell.label}
              />
            ))}
          </div>
        </div>
        <p className="calendar-date-note">Only exact watched dates appear as daily activity; month/year-only dates are counted in the total.</p>
        <div className="heatmap-legend"><span>Less</span>{[0, 1, 2, 3, 4].map((level) => <i className={`activity-level-${level}`} key={level} />)}<span>More</span></div>
      </article>

      <div className="stats-extras-grid">
        <article className="glass-panel monthly-challenge">
          <p className="eyebrow">THIS MONTH&apos;S CHALLENGE</p>
          <h2>Discover a new country</h2>
          <p>Watch a title from a country you haven&apos;t explored before this month.</p>
          <div className="challenge-progress"><span>{newCountries.length ? "Complete" : "In progress"}</span><strong>{newCountries.length ? "1 / 1" : "0 / 1"}</strong></div>
          <div className="goal-track"><i style={{ width: newCountries.length ? "100%" : "0%" }} /></div>
          {newCountries.length > 0 && <small className="challenge-countries">New: {newCountries.join(", ")}</small>}
          {watched.some((title) => watchedMonth(title.watchedDate, title.watchedDatePrecision) === monthPrefix && !(title.countries?.length))
            && newCountries.length === 0 && <small className="challenge-countries">Add country metadata to this month&apos;s watched titles to track progress.</small>}
        </article>

        <article className="glass-panel achievement-panel">
          <div className="section-heading"><div><p className="eyebrow">MILESTONES</p><h2>Your achievements</h2></div><span>{badges.filter((badge) => badge.earned).length} / {badges.length}</span></div>
          <div className="achievement-grid">
            {badges.map(({ title, description, earned, Icon }) => (
              <div className={`achievement ${earned ? "earned" : ""}`} key={title} aria-label={`${title}: ${earned ? "earned" : "locked"}`}>
                <Icon size={18} />
                <span><strong>{title}</strong><small>{description}</small></span>
                <i>{earned ? "Earned" : "Locked"}</i>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

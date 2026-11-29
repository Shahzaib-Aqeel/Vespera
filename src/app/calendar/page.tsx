import Link from "next/link";
import AppShell from "@/components/AppShell";
import { getLibrary } from "@/lib/library";
import { watchedDay } from "@/lib/watched-date";

export const instant = false;

type CalendarEvent = { title: string; kind: "watched" | "release" };

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const params = await searchParams;
  const match = /^(\d{4})-(\d{2})$/.exec(params.month ?? "");
  const selectedYear = match ? Number(match[1]) : new Date().getFullYear();
  const selectedMonth = match ? Number(match[2]) - 1 : new Date().getMonth();
  const validMonth = selectedYear >= 1900 && selectedYear <= 2200 && selectedMonth >= 0 && selectedMonth <= 11;
  const year = validMonth ? selectedYear : new Date().getFullYear();
  const month = validMonth ? selectedMonth : new Date().getMonth();
  const monthDate = new Date(Date.UTC(year, month, 1));
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const title = monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const previousMonth = new Date(Date.UTC(year, month - 1, 1));
  const nextMonth = new Date(Date.UTC(year, month + 1, 1));
  const previousKey = `${previousMonth.getUTCFullYear()}-${String(previousMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  const nextKey = `${nextMonth.getUTCFullYear()}-${String(nextMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  const library = await getLibrary();
  const events = new Map<string, CalendarEvent[]>();
  const addEvent = (date: string, event: CalendarEvent) => {
    const current = events.get(date) ?? [];
    current.push(event);
    events.set(date, current);
  };
  library.forEach((item) => {
    const watchedDate = watchedDay(item.watchedDate, item.watchedDatePrecision);
    if (item.status === "completed" && watchedDate?.startsWith(`${monthKey}-`)) {
      addEvent(watchedDate, { title: item.title, kind: "watched" });
    }
    const releaseDate = /^(\d{4}-\d{2}-\d{2})/.exec(item.releaseDate ?? "")?.[1];
    if (item.status === "watchlist" && releaseDate?.startsWith(`${monthKey}-`)) {
      addEvent(releaseDate, { title: item.title, kind: "release" });
    }
  });

  const firstOffset = (monthDate.getUTCDay() + 6) % 7;
  const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const slots = firstOffset + dayCount;
  const weeks = Math.ceil(slots / 7);
  const todayKey = new Date().toISOString().slice(0, 10);

  return (
    <AppShell
      title={title}
      eyebrow="CALENDAR · WATCH HISTORY & RELEASES"
      actions={
        <div className="calendar-navigation">
          <Link className="secondary-button" href={`/calendar?month=${previousKey}`} aria-label="Previous month">←</Link>
          <Link className="secondary-button" href={`/calendar?month=${nextKey}`} aria-label="Next month">→</Link>
        </div>
      }
    >
      <div className="calendar-legend">
        <span><i className="watched-event" /> Watched</span>
        <span><i className="release-event" /> Watchlist release</span>
      </div>
      <p className="calendar-date-note">Watched entries with month-only, year-only, or unknown dates are not placed on a specific calendar day.</p>
      {events.size === 0 && <p className="empty-inline">No watched titles or watchlist release dates in {title}.</p>}
      <section
        className="calendar-grid glass-panel"
        style={{ "--calendar-weeks": weeks } as React.CSSProperties}
        aria-label={`${title} calendar`}
      >
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <span className="calendar-weekday" key={day}>{day}</span>
        ))}
        {Array.from({ length: weeks * 7 }, (_, index) => {
          const day = index - firstOffset + 1;
          if (day < 1 || day > dayCount) {
            return <div className="calendar-day calendar-blank" key={`blank-${index}`} aria-hidden="true" />;
          }
          const date = `${monthKey}-${String(day).padStart(2, "0")}`;
          return (
            <div className={`calendar-day ${date === todayKey ? "today" : ""}`} key={date} aria-label={date}>
              <span>{day}</span>
              {(events.get(date) ?? []).map((event, eventIndex) => (
                <small className={`calendar-event ${event.kind === "watched" ? "watched-event" : "release-event"}`} key={`${event.kind}-${event.title}-${eventIndex}`}>
                  {event.title}
                </small>
              ))}
            </div>
          );
        })}
      </section>
    </AppShell>
  );
}

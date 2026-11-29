"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ReelTitle } from "@/lib/types";
import { formatWatchedDate } from "@/lib/watched-date";

type JournalFilter = "Everything" | "Favorite thoughts" | "Notes" | "Highlights";

const filters: JournalFilter[] = ["Everything", "Favorite thoughts", "Notes", "Highlights"];

function sidebarDate(title: ReelTitle) {
  if (title.watchedDatePrecision === "unknown") return "Unknown";
  const date = title.watchedDate ?? title.addedAt;
  if (!date) return "No date";
  const precision = title.watchedDate ? title.watchedDatePrecision : "exact";
  if (precision === "year") return date.slice(0, 4);
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  if (!year || !month) return "No date";
  return new Date(Date.UTC(year, month - 1, day || 1)).toLocaleDateString(undefined, {
    month: "short",
    ...(precision === "month" ? {} : { day: "numeric" }),
    year: "2-digit",
    timeZone: "UTC",
  });
}

function entryDateLabel(title: ReelTitle) {
  if (title.watchedDatePrecision === "unknown") return "Watched date unknown";
  if (title.watchedDate) return `Watched · ${formatWatchedDate(title.watchedDate, title.watchedDatePrecision)}`;
  if (title.addedAt) return `Added · ${sidebarDate(title)}`;
  return "Date unknown";
}

function hasFilter(title: ReelTitle, filter: JournalFilter) {
  if (filter === "Favorite thoughts") return Boolean(title.favoriteThoughts);
  if (filter === "Notes") return Boolean(title.notes || title.randomThoughts);
  if (filter === "Highlights") return Boolean(title.highlights?.length || title.lowlights?.length);
  return true;
}

export default function JournalCollection({ titles }: { titles: ReelTitle[] }) {
  const [filter, setFilter] = useState<JournalFilter>("Everything");
  const [activeId, setActiveId] = useState(titles[0]?.id ?? "");
  const entries = useMemo(
    () => titles.filter((title) => hasFilter(title, filter)),
    [titles, filter],
  );
  const selectedId = entries.some((title) => title.id === activeId) ? activeId : entries[0]?.id ?? "";
  const selectedTitle = entries.find((title) => title.id === selectedId);

  return (
    <>
      <div className="journal-toolbar glass-panel">
        <div className="journal-filters" role="tablist" aria-label="Filter journal entries">
          {filters.map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={filter === item}
              className={filter === item ? "active" : ""}
              key={item}
              onClick={() => setFilter(item)}
            >{item}</button>
          ))}
        </div>
        <span>{entries.length} {entries.length === 1 ? "entry" : "entries"}</span>
      </div>
      {entries.length ? (
        <div className="journal-layout">
          <aside className="journal-dates glass-panel" aria-label="Journal entries">
            <p className="eyebrow">JOURNAL ENTRIES</p>
            <nav className="journal-date-list" aria-label="Choose a journal entry">
              {entries.map((title) => (
                <button
                  type="button"
                  className={selectedId === title.id ? "active" : ""}
                  key={title.id}
                  onClick={() => setActiveId(title.id)}
                  aria-pressed={selectedId === title.id}
                  aria-label={`Show journal entry for ${title.title}`}
                >
                  <span>{sidebarDate(title)}</span>
                  <span className="journal-date-title">{title.title}</span>
                </button>
              ))}
            </nav>
          </aside>
          <section className="journal-feed" aria-label="Selected journal entry" aria-live="polite">
            {selectedTitle && (
              <article className="journal-entry glass-panel" key={selectedTitle.id}>
                <Image src={selectedTitle.poster} alt={`${selectedTitle.title} poster`} width={180} height={270} unoptimized />
                <div className="journal-entry-content">
                  <p className="eyebrow journal-entry-date">{entryDateLabel(selectedTitle)}</p>
                  <h2><Link href={`/title/${selectedTitle.id}`}>{selectedTitle.title}</Link></h2>
                  {selectedTitle.favoriteThoughts && <JournalNote label="Favorite thoughts" text={selectedTitle.favoriteThoughts} />}
                  {selectedTitle.notes && <JournalNote label="Notes" text={selectedTitle.notes} />}
                  {selectedTitle.randomThoughts && <JournalNote label="Random thoughts" text={selectedTitle.randomThoughts} />}
                  {selectedTitle.highlights?.length ? <JournalList label="Highlights" items={selectedTitle.highlights} /> : null}
                  {selectedTitle.lowlights?.length ? <JournalList label="Lowlights" items={selectedTitle.lowlights} /> : null}
                  {selectedTitle.tags.length > 0 && <div className="entry-tags">{selectedTitle.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
                  <Link className="journal-open-link" href={`/title/${selectedTitle.id}`}>Open title details</Link>
                </div>
              </article>
            )}
          </section>
        </div>
      ) : (
        <div className="empty-state glass-panel">
          <h2>{titles.length ? "No entries in this section" : "Your journal is waiting"}</h2>
          <p>{titles.length
            ? "Choose another journal filter."
            : "Add favorite thoughts, notes, or highlights to a title and they will appear here."}</p>
          {titles.length > 0 && (
            <button className="secondary-button journal-reset" onClick={() => setFilter("Everything")}>Show everything</button>
          )}
        </div>
      )}
    </>
  );
}

function JournalNote({ label, text }: { label: string; text: string }) {
  return (
    <section className="journal-note">
      <p className="eyebrow">{label}</p>
      <blockquote>{text}</blockquote>
    </section>
  );
}

function JournalList({ label, items }: { label: string; items: string[] }) {
  return (
    <section className="journal-note">
      <p className="eyebrow">{label}</p>
      <ul>{items.map((item, index) => <li key={`${label}-${index}`}>{item}</li>)}</ul>
    </section>
  );
}

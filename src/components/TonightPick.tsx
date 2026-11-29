"use client";

import { useMemo, useState } from "react";
import { Shuffle, Star } from "lucide-react";
import Link from "next/link";
import type { ReelTitle } from "@/lib/types";

const moods = [
  { label: "Cozy", genres: ["family", "romance", "animation", "comedy"], terms: ["cozy", "comfort", "feel-good"] },
  { label: "Dreamy", genres: ["fantasy", "science fiction", "sci-fi", "animation", "adventure"], terms: ["dreamy", "whimsical", "magical"] },
  { label: "Thrilling", genres: ["thriller", "action", "crime", "mystery"], terms: ["thrilling", "suspenseful", "tense"] },
  { label: "Funny", genres: ["comedy", "family", "animation"], terms: ["funny", "humorous", "laugh"] },
  { label: "Scary", genres: ["horror", "thriller", "mystery"], terms: ["scary", "spooky", "frightening"] },
  { label: "Emotional", genres: ["drama", "romance"], terms: ["emotional", "heartfelt", "crying", "sad"] },
];

export default function TonightPick({ titles }: { titles: ReelTitle[] }) {
  const [mood, setMood] = useState("Dreamy");
  const [timeBudget, setTimeBudget] = useState("any");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const matches = useMemo(() => {
    const selected = moods.find((item) => item.label === mood);
    if (!selected) return [];
    return titles.filter((title) => {
      const metadata = [...title.genres, ...(title.moods ?? []), ...title.tags]
        .map((value) => value.trim().toLocaleLowerCase());
      const moodMatches = [...selected.genres, ...selected.terms].some((term) =>
        metadata.some((value) => value === term || value.includes(term)),
      );
      const maximumRuntime = timeBudget === "any" ? null : Number(timeBudget);
      const runtimeMatches = maximumRuntime === null || (title.runtime !== undefined && title.runtime <= maximumRuntime);
      return moodMatches && runtimeMatches;
    });
  }, [mood, timeBudget, titles]);
  const pick = matches.find((title) => title.id === pickedId) ?? matches[0];

  const shuffle = () => {
    if (matches.length < 2) return;
    const alternatives = matches.filter((title) => title.id !== pick?.id);
    setPickedId(alternatives[Math.floor(Math.random() * alternatives.length)].id);
  };

  return (
    <article className="pick-card glass-panel">
      <div className="pick-heading">
        <div><p className="eyebrow">TONIGHT&apos;S PICK</p><h3>What feels right?</h3></div>
        <button className="icon-button" aria-label="Shuffle a title" onClick={shuffle} disabled={matches.length < 2}><Shuffle size={18} /></button>
      </div>
      <div className="mood-options">
        {moods.map((item) => (
          <button
            className={mood === item.label ? "selected" : ""}
            aria-pressed={mood === item.label}
            onClick={() => { setMood(item.label); setPickedId(null); }}
            key={item.label}
          >
            {item.label}
          </button>
        ))}
      </div>
      <label className="tonight-time-budget">Time available
        <select value={timeBudget} onChange={(event) => { setTimeBudget(event.target.value); setPickedId(null); }}>
          <option value="any">Any runtime</option>
          <option value="90">Up to 90 minutes</option>
          <option value="120">Up to 2 hours</option>
          <option value="150">Up to 2.5 hours</option>
        </select>
      </label>
      {pick ? (
        <Link className="tonight-result" href={`/title/${pick.id}`} aria-label={`Open ${pick.title}`}>
          {pick.poster ? <img src={pick.poster} alt="" loading="lazy" decoding="async" /> : <div className="pick-empty-art">V</div>}
          <div><p>From your {mood.toLocaleLowerCase()} watchlist</p><h4>{pick.title}</h4><span><Star size={14} /> Personal match</span></div>
          <span className="result-arrow" aria-hidden="true">↗</span>
        </Link>
      ) : (
        <div className="tonight-result tonight-empty" aria-live="polite">
          <div className="pick-empty-art">V</div>
          <div><p>No {mood.toLocaleLowerCase()} picks match</p><h4>Try another mood or time</h4><span>Add matching genres or mood tags, or broaden your time limit.</span></div>
        </div>
      )}
    </article>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Shuffle } from "lucide-react";
import type { ReelTitle } from "@/lib/types";

const moods = [
  { value: "any", label: "Any mood", genres: [] },
  { value: "light", label: "Light & funny", genres: ["Comedy", "Family", "Animation"] },
  { value: "thrilling", label: "Thrilling", genres: ["Thriller", "Action", "Crime", "Mystery"] },
  { value: "thoughtful", label: "Thought-provoking", genres: ["Drama", "Science Fiction", "History", "Documentary"] },
  { value: "cozy", label: "Cozy", genres: ["Romance", "Family", "Fantasy", "Animation"] },
  { value: "adventurous", label: "Adventurous", genres: ["Adventure", "Fantasy", "Action"] },
];

export default function SurprisePick({ titles }: { titles: ReelTitle[] }) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [mood, setMood] = useState("any");
  const [minutes, setMinutes] = useState("any");
  const matchingTitles = useMemo(() => {
    const moodFilter = moods.find((item) => item.value === mood);
    return titles.filter((title) => {
      if (minutes !== "any" && (title.runtime === undefined || title.runtime > Number(minutes))) return false;
      return !moodFilter?.genres.length || moodFilter.genres.some((genre) =>
        title.genres.some((titleGenre) => titleGenre.toLowerCase() === genre.toLowerCase()),
      );
    });
  }, [titles, mood, minutes]);
  const pick = matchingTitles.find((title) => title.id === pickedId) ?? matchingTitles[0];
  const backdrop = pick?.backdrop?.replace(/\/t\/p\/(?:w1280|original)\//, "/t/p/w780/");

  const shuffle = () => {
    if (matchingTitles.length < 2) return;
    const options = matchingTitles.filter((title) => title.id !== pick?.id);
    setPickedId(options[Math.floor(Math.random() * options.length)].id);
  };

  return (
    <article className="discover-hero glass-panel">
      {backdrop && <img className="discover-pick-backdrop" src={backdrop} alt="" loading="lazy" decoding="async" />}
      <div className="discover-heading">
        <div>
          <p className="eyebrow">{pick ? "TONIGHT'S PICK · FROM YOUR QUEUE" : "TONIGHT'S PICK"}</p>
          <h2>{pick
            ? <Link className="discover-title-link" href={`/title/${pick.id}`}>{pick.title}</Link>
            : titles.length ? "No titles match those filters." : "Build a queue worth choosing from."}</h2>
          <p>
            {pick
              ? `${pick.genres.join(", ") || "Personal pick"} · ${pick.year || "Release year unknown"}${pick.runtime ? ` · ${pick.runtime} min` : ""}`
              : titles.length
                ? "Try another mood or runtime, or add titles to your watchlist."
                : "Add titles to your watchlist and Vespera will help you choose tonight."}
          </p>
        </div>
        <button className="secondary-button" onClick={shuffle} disabled={matchingTitles.length < 2}>
          <Shuffle size={16} /> Surprise me
        </button>
      </div>
      <div className="pick-filters">
        <label>Mood
          <select value={mood} onChange={(event) => { setMood(event.target.value); setPickedId(null); }}>
            {moods.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label>Time available
          <select value={minutes} onChange={(event) => { setMinutes(event.target.value); setPickedId(null); }}>
            <option value="any">Any runtime</option>
            <option value="90">Under 90 minutes</option>
            <option value="120">Under 2 hours</option>
            <option value="150">Under 2½ hours</option>
          </select>
        </label>
        <span>{matchingTitles.length} {matchingTitles.length === 1 ? "match" : "matches"}</span>
      </div>
    </article>
  );
}

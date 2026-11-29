"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";

type HistoryRow = {
  recorded_at: string;
  rank: number;
  titles: { title: string } | null;
};

export default function RankingHistory() {
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = createBrowserSupabase();
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) throw new Error("Your session expired. Sign in again to load ranking history.");
        const response = await fetch("/api/rankings?type=heart", { headers: { Authorization: `Bearer ${token}` } });
        const payload = await response.json();
        if (!response.ok) {
          const message = String(payload.error ?? "");
          if (message.includes("ranking_history")) {
            throw new Error("Ranking history needs the latest Supabase schema and RLS SQL applied.");
          }
          throw new Error(message || "Could not load ranking history.");
        }
        if (active) setHistory(payload.history ?? []);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load ranking history.");
      }
    })();
    return () => { active = false; };
  }, []);
  if (!history.length && !error) return null;
  return (
    <article className="glass-panel ranking-history">
      <p className="eyebrow">RANKING HISTORY</p>
      {error && <p className="ranking-history-error" role="alert">{error}</p>}
      {history.slice(0, 8).map((row, index) => (
        <div key={`${row.recorded_at}-${row.rank}-${index}`}><span>#{row.rank}</span><strong>{row.titles?.title ?? "Title"}</strong><small>{new Date(row.recorded_at).toLocaleDateString()}</small></div>
      ))}
    </article>
  );
}

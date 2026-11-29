"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type { ReelTitle } from "@/lib/types";
import { createBrowserSupabase } from "@/lib/supabase-browser";

export default function TierList({ titles }: { titles: ReelTitle[] }) {
  const tiers = ["S", "A", "B", "C", "D"];
  const [placements, setPlacements] = useState<Record<string, string>>({});
  const [storageKey, setStorageKey] = useState("");
  const [message, setMessage] = useState("");
  const updatePlacements = (update: (current: Record<string, string>) => Record<string, string>) => {
    setMessage("");
    const next = update(placements);
    setPlacements(next);
    if (storageKey) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch (reason) {
        setMessage(reason instanceof Error ? reason.message : "Could not save tier placements on this device.");
      }
    }
  };

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = createBrowserSupabase();
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error("Sign in to save your tier placements on this device.");
        const key = `vespera:tier-list:${data.user.id}`;
        if (active) setStorageKey(key);
        const saved = window.localStorage.getItem(key);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            throw new Error("Saved tier placements could not be read.");
          }
          if (active) setPlacements(parsed as Record<string, string>);
        }
      } catch (reason) {
        if (active) setMessage(reason instanceof Error ? reason.message : "Could not load saved tier placements.");
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <section className="tier-list">
      <div className="tier-list-heading"><p className="eyebrow">YOUR TIER LIST</p><span>Choose a tier for each poster · saved on this device</span></div>
      {tiers.map((tier) => (
        <section className={`tier-row tier-row-${tier.toLowerCase()}`} key={tier}>
          <strong aria-label={`Tier ${tier}`}>{tier}</strong>
          <div className="tier-posters">
            {titles.filter((title) => placements[title.id] === tier).map((title) => (
              <article className="tier-poster" key={title.id}>
                <Image src={title.poster} alt={`${title.title} poster`} width={72} height={100} unoptimized />
                <span title={title.title}>{title.title}</span>
                <button
                  type="button"
                  aria-label={`Remove ${title.title} from tier ${tier}`}
                  onClick={() => updatePlacements((current) => ({ ...current, [title.id]: "" }))}
                >×</button>
              </article>
            ))}
          </div>
        </section>
      ))}
      <div className="tier-pool">
        {titles.filter((title) => !placements[title.id]).map((title) => (
          <label className="tier-pool-item" key={title.id}>
            <Image src={title.poster} alt="" width={72} height={100} unoptimized />
            <span title={title.title}>{title.title}</span>
            <select value="" onChange={(event) => updatePlacements((current) => ({ ...current, [title.id]: event.target.value }))} aria-label={`Place ${title.title} in tier`}>
              <option value="" disabled>Tier…</option>
              {tiers.map((tier) => <option value={tier} key={tier}>Tier {tier}</option>)}
            </select>
          </label>
        ))}
      </div>
      {message && <p className="tier-list-message" role="status">{message}</p>}
    </section>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";

type DiscoverTitle = {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  year: string;
  poster: string | null;
  synopsis: string;
  rating: number;
};
type Provider = { id: number; name: string; logo: string | null; category: string };

export default function DiscoveryFeed() {
  const [trending, setTrending] = useState<DiscoverTitle[]>([]);
  const [upcoming, setUpcoming] = useState<DiscoverTitle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [preferencesError, setPreferencesError] = useState("");
  const [region, setRegion] = useState("US");
  const [streamingServices, setStreamingServices] = useState<string[]>([]);
  const [onlyMyServices, setOnlyMyServices] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [activeProviders, setActiveProviders] = useState<number | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [providerMessage, setProviderMessage] = useState("");
  const [similarTo, setSimilarTo] = useState<DiscoverTitle | null>(null);
  const [similarTitles, setSimilarTitles] = useState<DiscoverTitle[]>([]);

  useEffect(() => {
    let active = true;
    const loadPreferences = async () => {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return null;
      const response = await fetch("/api/settings", { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not load streaming preferences");
      const settings = payload.settings?.data as Record<string, unknown> | undefined;
      return {
        streamingRegion: typeof settings?.streamingRegion === "string" ? settings.streamingRegion : undefined,
        streamingServices: Array.isArray(settings?.streamingServices)
          ? settings.streamingServices.filter((service): service is string => typeof service === "string")
          : [],
      };
    };
    Promise.all([
      fetch("/api/discover/trending").then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not load trending titles");
        return payload.results as DiscoverTitle[];
      }),
      fetch("/api/discover/upcoming").then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not load upcoming titles");
        return payload.results as DiscoverTitle[];
      }),
    ]).then(([trendingTitles, upcomingTitles]) => {
      if (!active) return;
      setTrending(trendingTitles.slice(0, 8));
      setUpcoming(upcomingTitles.slice(0, 8));
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Could not load discovery data");
    }).finally(() => { if (active) setLoading(false); });
    void loadPreferences().then((preferences) => {
      if (!active || !preferences) return;
      if (preferences.streamingRegion) setRegion(preferences.streamingRegion);
      setStreamingServices(preferences.streamingServices);
    }).catch((reason: unknown) => {
      if (active) setPreferencesError(reason instanceof Error ? reason.message : "Could not load streaming preferences");
    });
    return () => { active = false; };
  }, []);

  const addToWatchlist = async (title: DiscoverTitle) => {
    setBusy(title.id);
    setMessage("");
    try {
      const supabase = createBrowserSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const detailsResponse = await fetch(`/api/title/${title.id}?type=${title.mediaType}`);
      const details = await detailsResponse.json();
      if (!detailsResponse.ok) throw new Error(details.error ?? "Could not load title details");
      const response = await fetch("/api/titles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          tmdbId: title.id,
          type: title.mediaType === "tv" ? "series" : "movie",
          title: details.title ?? details.name ?? title.title,
          originalTitle: details.original_title ?? details.original_name,
          releaseDate: details.release_date ?? details.first_air_date,
          originCountries: details.origin_country ?? [],
          originalLanguage: details.original_language,
          spokenLanguages: (details.spoken_languages ?? []).map((language: { english_name?: string; name?: string }) => language.english_name ?? language.name).filter(Boolean),
          runtimeMinutes: details.runtime ?? details.episode_run_time?.[0],
          genres: (details.genres ?? []).map((genre: { name: string }) => genre.name),
          directors: details.credits?.crew?.filter((person: { job?: string }) => person.job === "Director").map((person: { name: string }) => person.name) ?? [],
          creators: (details.created_by ?? []).map((person: { name: string }) => person.name),
          cast: details.credits?.cast?.slice(0, 10).map((person: { name: string; character?: string }) => ({ name: person.name, character: person.character })) ?? [],
          synopsis: details.overview,
          posterUrl: details.poster_path ? `https://image.tmdb.org/t/p/w500${details.poster_path}` : "",
          backdropUrl: details.backdrop_path ? `https://image.tmdb.org/t/p/w1280${details.backdrop_path}` : "",
          status: "watchlist",
          addedFrom: "discovery",
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not add title");
      setMessage(`${title.title} added to your watchlist.`);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not add title");
    } finally {
      setBusy(null);
    }
  };

  const showProviders = async (title: DiscoverTitle) => {
    setActiveProviders(title.id);
    setProviders([]);
    setOnlyMyServices(false);
    setProviderMessage("Checking availability…");
    try {
      const response = await fetch(`/api/title/${title.id}/watch-providers?type=${title.mediaType}&region=${region}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not check availability");
      setProviders(payload.providers as Provider[]);
      setProviderMessage(payload.providers.length ? "" : `No streaming providers listed for ${region}.`);
    } catch (reason) {
      setProviderMessage(reason instanceof Error ? reason.message : "Could not check availability");
    }
  };

  const visibleProviders = onlyMyServices
    ? providers.filter((provider) => streamingServices.some((service) => service.toLocaleLowerCase() === provider.name.toLocaleLowerCase()))
    : providers;

  const showSimilar = async (title: DiscoverTitle) => {
    setSimilarTo(title);
    setSimilarTitles([]);
    setMessage("");
    try {
      const response = await fetch(`/api/title/${title.id}/recommendations?type=${title.mediaType}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not load recommendations");
      setSimilarTitles((payload.results as DiscoverTitle[]).slice(0, 4));
      if (!payload.results.length) setMessage(`No recommendations found for ${title.title}.`);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Could not load recommendations");
    }
  };

  return (
    <section className="discovery-feed">
      <div className="section-heading discovery-feed-heading">
        <div><p className="eyebrow">FROM TMDB</p><h2>Out in the world</h2></div>
        <label className="region-select">Streaming region
          <select value={region} onChange={(event) => setRegion(event.target.value)}>
            <option value="US">United States</option><option value="GB">United Kingdom</option>
            <option value="CA">Canada</option><option value="AU">Australia</option>
            <option value="IN">India</option><option value="NZ">New Zealand</option>
          </select>
        </label>
      </div>
      {preferencesError && <p className="discovery-message" role="status">{preferencesError} You can still select a region and view all listed services.</p>}
      {loading && <div className="empty-inline">Finding trending and upcoming titles…</div>}
      {error && <div className="empty-inline discovery-error" role="alert">{error}</div>}
      {message && <p className="discovery-message" role="status">{message}</p>}
      {similarTo && (
        <div className="similar-panel glass-panel">
          <div className="section-heading"><div><p className="eyebrow">YOU MIGHT ALSO LIKE</p><h2>Because you picked {similarTo.title}</h2></div><button className="text-button" onClick={() => setSimilarTo(null)}>Close</button></div>
          {similarTitles.length ? <div className="mini-discovery-grid">{similarTitles.map((title) => <DiscoverCard key={title.id} title={title} busy={busy === title.id} onAdd={() => addToWatchlist(title)} onProviders={() => void showProviders(title)} onSimilar={() => void showSimilar(title)} />)}</div> : !message && <p className="empty-inline">Loading recommendations…</p>}
        </div>
      )}
      {!loading && !error && (
        <>
          <h3 className="feed-subheading">Trending this week</h3>
          <div className="mini-discovery-grid">{trending.map((title) => <DiscoverCard key={title.id} title={title} busy={busy === title.id} onAdd={() => addToWatchlist(title)} onProviders={() => void showProviders(title)} onSimilar={() => void showSimilar(title)} />)}</div>
          <h3 className="feed-subheading">Upcoming movies</h3>
          <div className="mini-discovery-grid">{upcoming.map((title) => <DiscoverCard key={title.id} title={title} busy={busy === title.id} onAdd={() => addToWatchlist(title)} onProviders={() => void showProviders(title)} onSimilar={() => void showSimilar(title)} />)}</div>
        </>
      )}
      {activeProviders !== null && (
        <div className="provider-panel glass-panel">
          <div><p className="eyebrow">WHERE TO WATCH · {region}</p><button className="text-button" onClick={() => setActiveProviders(null)}>Close</button></div>
          {streamingServices.length > 0 && providers.length > 0 && (
            <label className="provider-filter"><input type="checkbox" checked={onlyMyServices} onChange={(event) => setOnlyMyServices(event.target.checked)} /> Only show my services</label>
          )}
          {providerMessage && <p>{providerMessage}</p>}
          {providers.length > 0 && visibleProviders.length === 0 && <p>No matching services found. Check your saved service names in Settings.</p>}
          {visibleProviders.length > 0 && <div className="provider-list">{visibleProviders.map((provider, index) => <span key={`${provider.id}-${provider.category}-${index}`}>{provider.logo && <Image src={provider.logo} alt="" width={24} height={24} unoptimized />} {provider.name} · {provider.category}</span>)}</div>}
        </div>
      )}
      <p className="tmdb-attribution">This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming listings may vary by region.</p>
    </section>
  );
}

function DiscoverCard({
  title,
  busy,
  onAdd,
  onProviders,
  onSimilar,
}: {
  title: DiscoverTitle;
  busy: boolean;
  onAdd: () => void;
  onProviders: () => void;
  onSimilar: () => void;
}) {
  return (
    <article className="mini-discovery-card glass-panel">
      {title.poster ? <Image src={title.poster} alt="" width={342} height={513} unoptimized /> : <div className="discovery-poster-fallback">{title.title}</div>}
      <div className="mini-discovery-copy">
        <span className="eyebrow">{title.year || "Coming soon"}{title.rating ? ` · ★ ${title.rating.toFixed(1)}` : ""}</span>
        <h4>{title.title}</h4>
        <p>{title.synopsis || "No synopsis available."}</p>
        <button className="primary-button" onClick={onAdd} disabled={busy}>{busy ? "Adding…" : "Add to watchlist"}</button>
        <div className="discovery-card-actions"><button onClick={onProviders}>Where to watch</button><button onClick={onSimilar}>Similar titles</button></div>
      </div>
    </article>
  );
}

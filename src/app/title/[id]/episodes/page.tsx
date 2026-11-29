import AppShell from "@/components/AppShell";
import EpisodeGrid from "@/components/EpisodeGrid";
import { getLibrary } from "@/lib/library";

export const instant = false;

type TmdbEpisode = {
  episode_number: number;
  name: string;
};

export default async function EpisodesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const library = await getLibrary();
  const title = library.find((item) => item.id === id);

  if (!title?.entryId) {
    return (
      <AppShell title="Episode tracker" eyebrow="SERIES">
        <div className="empty-state glass-panel"><h2>Title not found</h2><p>Add this series to your library first.</p></div>
      </AppShell>
    );
  }

  const episodes: { season: number; episode: number; title: string; watched: boolean }[] = [];
  let loadError = "";
  if (title.tmdbId) {
    const token = process.env.TMDB_READ_TOKEN;
    const headers: HeadersInit = token
      ? { Authorization: `Bearer ${token}` }
      : {};
    const key = process.env.TMDB_API_KEY;
    const detailParams = new URLSearchParams({ language: "en-US", append_to_response: "external_ids" });
    if (key) detailParams.set("api_key", key);
    const detailResponse = await fetch(`https://api.themoviedb.org/3/tv/${title.tmdbId}?${detailParams}`, { headers, cache: "force-cache" });
    if (detailResponse.ok) {
      const detail = await detailResponse.json();
      const saved = new Map((title.episodeProgress ?? []).map((item) => [`${item.season}-${item.episode}`, item.watched]));
      const seasons = (detail.seasons ?? []).filter((season: { season_number: number }) => season.season_number >= 1);
      const seasonResults = await Promise.all(seasons.map(async (season: { season_number: number }) => {
        const seasonParams = new URLSearchParams({ language: "en-US" });
        if (key) seasonParams.set("api_key", key);
        const seasonResponse = await fetch(`https://api.themoviedb.org/3/tv/${title.tmdbId}/season/${season.season_number}?${seasonParams}`, { headers, cache: "force-cache" });
        if (!seasonResponse.ok) return { season: season.season_number, episodes: null };
        const seasonDetail = await seasonResponse.json();
        return { season: season.season_number, episodes: (seasonDetail.episodes ?? []) as TmdbEpisode[] };
      }));
      const failedSeasons = seasonResults.flatMap((result) => result.episodes ? [] : [result.season]);
      for (const result of seasonResults) {
        for (const episode of result.episodes ?? []) {
          episodes.push({
            season: result.season,
            episode: episode.episode_number,
            title: episode.name,
            watched: saved.get(`${result.season}-${episode.episode_number}`) ?? false,
          });
        }
      }
      if (failedSeasons.length) {
        loadError = `Could not load season${failedSeasons.length > 1 ? "s" : ""} ${failedSeasons.join(", ")} from TMDB. Other available seasons can still be tracked.`;
      } else if (!episodes.length) {
        loadError = "TMDB has not returned any aired episode data for this series.";
      }
    } else {
      loadError = "Could not load this series from TMDB. Check the connection and try again.";
    }
  } else {
    loadError = "This manually added series has no TMDB ID, so episode data cannot be imported yet.";
  }

  return (
    <AppShell title={`${title.title} episodes`} eyebrow="EPISODE TRACKER">
      {loadError && <p className="form-error" role="alert">{loadError}</p>}
      {episodes.length ? (
        <EpisodeGrid entryId={title.entryId} episodes={episodes} />
      ) : (
        <div className="empty-state glass-panel"><h2>No episode data yet</h2><p>Choose a series with available TMDB episode data to use the tracker.</p></div>
      )}
    </AppShell>
  );
}

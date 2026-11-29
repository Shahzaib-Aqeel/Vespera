import AppShell from "@/components/AppShell";
import Link from "next/link";
import { getLibrary } from "@/lib/library";

export const instant = false;

export default async function WatchingPage() {
  const library = await getLibrary();
  const titles = library.filter((title) => title.status === "watching");
  return (
    <AppShell title="Continue watching" eyebrow="IN PROGRESS">
      <div className="progress-page">
        {titles.map((title) => (
          <article className="progress-card glass-panel" key={title.id}>
            <img src={title.backdrop ?? title.poster} alt="" />
            <div className="progress-card-shade" />
            <div className="progress-card-content">
              <p className="eyebrow">{title.type === "movie" ? "MOVIE" : "SERIES"}</p>
              <h2>{title.title}</h2>
              <p>{title.type !== "movie"
                ? `${title.episodeProgress?.filter((item) => item.watched).length ?? 0} / ${title.episodes ?? 0} episodes watched`
                : title.runtime ? `${title.runtime} min runtime` : "In your watching list"}</p>
              {typeof title.progress === "number" && (
                <div className="progress-row">
                  <div className="progress-track"><span style={{ width: `${title.progress}%` }} /></div>
                  <span>{title.progress}%</span>
                </div>
              )}
              {title.type !== "movie" && (
                <p className="progress-detail">{title.episodes
                  ? `${title.seasons ?? 0} ${title.seasons === 1 ? "season" : "seasons"} tracked`
                  : "Open the episode tracker to log progress"}</p>
              )}
              <Link className="continue-button" href={title.type === "movie" ? `/title/${title.id}` : `/title/${title.id}/episodes`}>Continue</Link>
            </div>
          </article>
        ))}
      </div>
      <div className="poster-grid compact-grid">
        {!titles.length && <div className="empty-state glass-panel"><h2>Nothing in progress</h2><p>Move a title to Watching and it will appear here.</p></div>}
      </div>
    </AppShell>
  );
}

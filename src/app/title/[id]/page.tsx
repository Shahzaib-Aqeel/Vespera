import AppShell from "@/components/AppShell";
import { getLibrary } from "@/lib/library";
import DetailEditor from "@/components/DetailEditor";
import { FavoriteToggle, TitleDetailTabs } from "@/components/TitleDetailControls";
import CloseToHeartToggle from "@/components/CloseToHeartToggle";

export const instant = false;

export default async function TitlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const library = await getLibrary();
  const title = library.find((item) => item.id === id);

  if (!title) {
    return (
      <AppShell title="Title not found" eyebrow="PERSONAL LIBRARY">
        <div className="empty-state glass-panel">
          <h2>This title is not in your library</h2>
          <p>Use Add title to create it and then return here.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={title.title} eyebrow={`${title.type.toUpperCase()} · ${title.year || "Unknown year"}`} actions={<><FavoriteToggle key={String(title.isFavorite)} titleId={title.id} entryId={title.entryId} isFavorite={title.isFavorite}/><CloseToHeartToggle entryId={title.entryId} closeToHeart={title.closeToHeart} reason={title.closeToHeartReason}/><DetailEditor title={title}/></>}>
      <article className="detail-hero glass-panel">
        {title.backdrop && <img className="detail-backdrop" src={title.backdrop} alt="" />}
        <div className="detail-shade" />
        <img className="detail-poster" src={title.poster} alt={`${title.title} poster`} />
        <div className="detail-content">
          <div className="detail-meta">
            {title.year > 0 && <span>{title.year}</span>}
            {title.runtime && <span>{Math.floor(title.runtime / 60)}h {title.runtime % 60}m</span>}
            {title.genres.map((genre) => <span key={genre}>{genre}</span>)}
          </div>
          <h2>{title.originalTitle ?? title.title}</h2>
          {title.synopsis && <p>{title.synopsis}</p>}
          <div className="detail-actions">
            <DetailEditor title={title} buttonLabel="Update entry"/>
          </div>
        </div>
      </article>
      <TitleDetailTabs title={title} />
    </AppShell>
  );
}

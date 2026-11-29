import AppShell from "@/components/AppShell";
import TitleCard from "@/components/TitleCard";
import { getLibrary } from "@/lib/library";
import { STATUS_LABELS } from "@/lib/status";

export const instant = false;

export default async function ArchivePage() {
  const titles = (await getLibrary({ includeArchived: true })).filter((title) => title.status === "archived");

  return (
    <AppShell title="Archive" eyebrow="HIDDEN, NEVER DELETED">
      {titles.length ? (
        <div className="poster-grid">{titles.map((title) => (
          <article key={title.id}>
            {title.archivedFromStatus && <p className="archive-origin">Archived from {STATUS_LABELS[title.archivedFromStatus]}</p>}
            <TitleCard title={title} />
          </article>
        ))}</div>
      ) : (
        <div className="empty-state glass-panel">
          <h2>Your archive is empty</h2>
          <p>Archived titles are hidden from regular views but remain in your library. Restore one by changing its status on the title card.</p>
        </div>
      )}
    </AppShell>
  );
}

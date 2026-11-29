import AppShell from "@/components/AppShell";
import TitleCard from "@/components/TitleCard";
import CloseToHeartToggle from "@/components/CloseToHeartToggle";
import { getLibrary } from "@/lib/library";

export const instant = false;

export default async function CloseToMyHeartPage() {
  const titles = (await getLibrary()).filter((title) => title.closeToHeart);

  return (
    <AppShell title="Close to My Heart" eyebrow="PERSONAL CONNECTIONS">
      {titles.length ? (
        <div className="poster-grid">
          {titles.map((title) => (
            <article key={title.id} className="heart-collection-card">
              <TitleCard title={title} />
              {title.closeToHeartReason && <p className="close-heart-card-reason">{title.closeToHeartReason}</p>}
              <CloseToHeartToggle entryId={title.entryId} closeToHeart reason={title.closeToHeartReason} />
              <small>{title.closeToHeartAddedAt
                ? `Added ${new Date(title.closeToHeartAddedAt).toLocaleDateString()}`
                : "A personal favorite, beyond its rating"}</small>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state glass-panel">
          <h2>Keep the stories that stay with you</h2>
          <p>Mark a title “Close to My Heart” for nostalgia, comfort, shared memories, or any reason that matters to you. It is separate from favorites and ratings.</p>
        </div>
      )}
    </AppShell>
  );
}

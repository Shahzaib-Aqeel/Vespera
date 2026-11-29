import AppShell from "@/components/AppShell";
import TitleCard from "@/components/TitleCard";
import SurprisePick from "@/components/SurprisePick";
import DiscoveryFeed from "@/components/DiscoveryFeed";
import { getLibrary } from "@/lib/library";

export const instant = false;

export default async function DiscoverPage() {
  const library = await getLibrary();
  const candidates = library.filter((title) => ["want_to_watch", "watchlist", "queued"].includes(title.status));
  return (
    <AppShell title="Discover" eyebrow="FIND SOMETHING GOOD">
      <SurprisePick titles={candidates} />
      <div className="section-heading"><div><p className="eyebrow">YOUR CANDIDATES</p><h2>Watchlist discoveries</h2></div></div>
      {candidates.length ? (
        <div className="poster-grid">{candidates.map((title) => <TitleCard key={title.id} title={title} />)}</div>
      ) : (
        <div className="empty-state glass-panel"><h2>No discoveries yet</h2><p>Add titles to your watchlist to enable personal picks.</p></div>
      )}
      <DiscoveryFeed />
    </AppShell>
  );
}

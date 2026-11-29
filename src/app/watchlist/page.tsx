import AppShell from "@/components/AppShell";
import { getLibrary } from "@/lib/library";
import WatchlistCollection from "@/components/WatchlistCollection";

export const instant = false;

export default async function WatchlistPage() {
  const library = await getLibrary();
  const titles = library.filter((title) => ["want_to_watch", "watchlist", "queued"].includes(title.status));
  return (
    <AppShell title="Watchlist" eyebrow={`QUEUE · ${titles.length} ${titles.length === 1 ? "TITLE" : "TITLES"}`}>
      <WatchlistCollection titles={titles} />
    </AppShell>
  );
}

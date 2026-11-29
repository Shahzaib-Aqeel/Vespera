import AppShell from "@/components/AppShell";
import WatchedCollection from "@/components/WatchedCollection";
import { getLibrary } from "@/lib/library";

export const instant = false;

export default async function WatchedPage() {
  const library = await getLibrary();
  const titles = library.filter((title) => title.status === "completed");
  return (
    <AppShell title="Watched" eyebrow={`YOUR DIARY · ${titles.length} ${titles.length === 1 ? "TITLE" : "TITLES"}`}>
      <WatchedCollection titles={titles} />
    </AppShell>
  );
}

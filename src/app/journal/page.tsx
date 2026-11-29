import AppShell from "@/components/AppShell";
import { getLibrary } from "@/lib/library";
import JournalCollection from "@/components/JournalCollection";
import Link from "next/link";

export const instant = false;

export default async function JournalPage() {
  const library = await getLibrary();
  const entries = library
    .filter((title) => title.favoriteThoughts || title.notes || title.randomThoughts || title.highlights?.length || title.lowlights?.length)
    .sort((a, b) => Date.parse(b.watchedDate ?? b.addedAt ?? "") - Date.parse(a.watchedDate ?? a.addedAt ?? ""));
  return (
    <AppShell title="Journal" eyebrow="YOUR THOUGHTS, IN ORDER" actions={<Link className="secondary-button" href="/search">Search journal</Link>}>
      <JournalCollection titles={entries} />
    </AppShell>
  );
}

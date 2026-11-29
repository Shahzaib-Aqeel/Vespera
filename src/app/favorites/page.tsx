import AppShell from "@/components/AppShell";
import FavoritesCollection from "@/components/FavoritesCollection";
import { getLibrary } from "@/lib/library";
import RankingHistory from "@/components/RankingHistory";
import TierList from "@/components/TierList";

export const instant = false;

export default async function FavoritesPage() {
  const library = await getLibrary();
  const titles = library.filter((title) => title.isFavorite).sort((a, b) => (a.heartRank ?? 99) - (b.heartRank ?? 99));
  return (
    <AppShell title="Favorites" eyebrow="HEART RANKING">
      {titles[0] && <div className="rank-heading glass-panel">
        <div><span className="rank-number">01</span><p>YOUR #1</p><h2>{titles[0]?.title}</h2></div>
        <img src={titles[0]?.poster} alt="" />
      </div>}
      <FavoritesCollection titles={titles} />
      <div className="favorites-bottom-grid">
        <TierList titles={titles}/>
        <RankingHistory/>
      </div>
    </AppShell>
  );
}

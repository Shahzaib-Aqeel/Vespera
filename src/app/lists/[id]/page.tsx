import AppShell from "@/components/AppShell";
import TitleCard from "@/components/TitleCard";
import { supabaseAdmin } from "@/lib/supabase";
import { createServerSupabase } from "@/lib/supabase-server";
import type { ReelTitle } from "@/lib/types";
import ListItemControls from "@/components/ListItemControls";
import ListManager from "@/components/ListManager";

export const instant = false;

export default async function OneListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user || !supabaseAdmin) {
    return <AppShell title="List" eyebrow="CUSTOM COLLECTION"><div className="empty-state glass-panel"><h2>Sign in required</h2></div></AppShell>;
  }
  const { data: list } = await supabaseAdmin
    .from("lists")
    .select("*, list_items(*, titles(*))")
    .eq("id", id)
    .eq("user_id", userData.user.id)
    .single();
  const titles: ReelTitle[] = (list?.list_items ?? [])
    .sort((a: { rank: number | null }, b: { rank: number | null }) => (a.rank ?? 0) - (b.rank ?? 0))
    .map((item: { titles: Record<string, unknown> }) => {
      const title = item.titles;
      return {
        id: String(title.id),
        tmdbId: title.tmdb_id ? Number(title.tmdb_id) : undefined,
        type: String(title.type ?? "movie") as ReelTitle["type"],
        title: String(title.title),
        year: title.release_date ? Number(String(title.release_date).slice(0, 4)) || 0 : 0,
        runtime: title.runtime_minutes ? Number(title.runtime_minutes) : undefined,
        genres: Array.isArray(title.genres) ? title.genres.map(String) : [],
        poster: String(title.poster_url ?? "/next.svg"),
        backdrop: title.backdrop_url ? String(title.backdrop_url) : undefined,
        synopsis: String(title.synopsis ?? ""),
        rating: 0,
        status: "watchlist",
        isFavorite: false,
        tags: [],
      };
    });
  return (
    <AppShell title={list?.name ?? "List"} eyebrow={`CUSTOM LIST · ${titles.length} TITLES`} actions={list ? <ListManager list={{ id: list.id, name: list.name, description: list.description, private: list.private }}/>: undefined}>
      {titles.length ?       <div className="poster-grid">
        {titles.map((title) => (
          <div className="list-title-item" key={title.id}>
            <TitleCard title={title}/>
            <ListItemControls listId={id} titleId={title.id}/>
          </div>
        ))}
      </div> : (
        <div className="empty-state glass-panel"><h2>This list is empty</h2><p>Add titles from the watchlist or title detail page.</p></div>
      )}
    </AppShell>
  );
}

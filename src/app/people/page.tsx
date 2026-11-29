import AppShell from "@/components/AppShell";
import { getLibrary } from "@/lib/library";

export const instant = false;

export default async function PeoplePage() {
  const library = await getLibrary();
  const people = new Map<string, typeof library>();
  library.forEach((title) => {
    if (!title.recommendedBy) return;
    const existing = people.get(title.recommendedBy) ?? [];
    people.set(title.recommendedBy, [...existing, title]);
  });

  return (
    <AppShell title="People" eyebrow="WHO LED YOU HERE">
      {people.size ? (
        <div className="people-grid">
          {[...people.entries()].map(([name, titles]) => {
            const watched = titles.filter((title) => title.status === "completed");
            const ratings = watched.map((title) => title.rating).filter((rating) => rating > 0);
            const average = ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : 0;
            return (
              <article className="person-card glass-panel" key={name}>
                <div className="person-avatar">{name.slice(0, 1).toUpperCase()}</div>
                <h2>{name}</h2>
                <div className="person-stats">
                  <div><strong>{titles.length}</strong><span>Recommended</span></div>
                  <div><strong>{watched.length}</strong><span>Watched</span></div>
                  <div><strong>{average ? average.toFixed(1) : "—"}</strong><span>Avg. rating</span></div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state glass-panel"><h2>No recommenders yet</h2><p>Add a recommender to a title and people will appear here.</p></div>
      )}
    </AppShell>
  );
}

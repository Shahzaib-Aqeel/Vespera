import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Clapperboard, Clock3, Globe2, Play, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import { getLibrary } from "@/lib/library";
import ShareReview from "@/components/ShareReview";
import { createServerSupabase } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase";
import { getAvailableRecapYear } from "@/lib/yearly-recap";

export const instant = false;

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ year: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  const [{ year }, query] = await Promise.all([params, searchParams]);
  const preview = process.env.NODE_ENV === "development" && query.preview === "1";
  if (!/^\d{4}$/.test(year) || (!preview && year !== getAvailableRecapYear())) notFound();

  const library = await getLibrary({ includeArchived: true });
  const supabase = await createServerSupabase();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user || !supabaseAdmin) {
    return <AppShell title={`${year} in review`} eyebrow="VESPERA YEARBOOK"><div className="empty-state glass-panel"><h2>Sign in to view your recap</h2></div></AppShell>;
  }
  const { data: sessions, error } = await supabaseAdmin
    .from("watch_sessions")
    .select("entry_id, watched_on, watched_date_precision, completed_at")
    .eq("user_id", userData.user.id)
    .not("completed_at", "is", null);
  if (error) throw new Error(`Could not load your viewing sessions: ${error.message}`);
  const yearSessions = (sessions ?? []).filter((session) => {
    const date = session.watched_on
      ? String(session.watched_on)
      : session.completed_at ? String(session.completed_at) : "";
    return date.startsWith(year);
  });
  const titleByEntryId = new Map(library.flatMap((title) => title.entryId ? [[title.entryId, title] as const] : []));
  const watched = [...new Map(yearSessions
    .map((session) => titleByEntryId.get(String(session.entry_id)))
    .filter((title): title is (typeof library)[number] => Boolean(title))
    .map((title) => [title.id, title])).values()];
  const knownMovieHours = yearSessions.reduce((sum, session) => {
    const title = titleByEntryId.get(String(session.entry_id));
    return sum + (title?.type === "movie" ? title.runtime ?? 0 : 0);
  }, 0) / 60;
  const genreCounts = new Map<string, number>();
  watched.forEach((title) => title.genres.forEach((genre) => genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1)));
  const topGenre = [...genreCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No genre data";
  const topGenreCount = genreCounts.get(topGenre) ?? 0;
  const highestRated = [...watched]
    .filter((title) => title.rating > 0)
    .sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))[0];
  const countries = new Set(watched.flatMap((title) => title.countries ?? []));
  const storyTitles = [...watched].sort((a, b) =>
    (b.rating || 0) - (a.rating || 0) || a.title.localeCompare(b.title),
  );
  const hours = Math.round(knownMovieHours);
  const summary = watched.length
    ? `Across ${yearSessions.length} viewing ${yearSessions.length === 1 ? "session" : "sessions"}, ${topGenre === "No genre data" ? "you made time for stories across the year." : `${topGenre} emerged as your signature genre.`}`
    : "A new year of stories is waiting to be discovered.";

  return (
    <AppShell title={`${year} in review`} eyebrow="YOUR VESPERA YEARBOOK">
      <div className="yearbook">
        <section className="review-yearbook-hero glass-panel">
          <div className="review-yearbook-copy">
            <p className="eyebrow"><Sparkles size={13} /> {preview ? "DEVELOPMENT PREVIEW · NOT PUBLISHED" : `YOUR ${year} STORY, REVISITED`}</p>
            <h2>Every story leaves a little light behind.</h2>
            <p className="review-yearbook-summary">
              {watched.length
                ? `You completed ${watched.length} ${watched.length === 1 ? "title" : "titles"} in ${year}. ${summary}`
                : `Your ${year} was a quieter chapter. ${summary}`}
            </p>
            <div className="review-yearbook-actions">
              <ShareReview year={year} watched={watched.length} hours={hours} />
              <span><span className="review-live-dot" /> {preview ? "Preview mode · not publicly available" : "Available January 1–31"}</span>
            </div>
          </div>
          <div className="review-year-stamp" aria-label={`${year} in stories`}>
            <span>YOUR YEAR</span>
            <strong>{year}</strong>
            <small>IN STORIES</small>
            <div className="review-year-orbit review-year-orbit-one" />
            <div className="review-year-orbit review-year-orbit-two" />
          </div>
        </section>

        <section className="review-stats" aria-label={`${year} recap statistics`}>
          <article className="glass-panel">
            <span className="review-stat-icon"><Clapperboard size={17} /></span>
            <strong>{watched.length}</strong>
            <span>stories completed</span>
          </article>
          <article className="glass-panel">
            <span className="review-stat-icon"><Play size={16} /></span>
            <strong>{yearSessions.length}</strong>
            <span>viewing sessions</span>
          </article>
          <article className="glass-panel">
            <span className="review-stat-icon"><Clock3 size={17} /></span>
            <strong>{hours}<small>h</small></strong>
            <span>known movie runtime</span>
          </article>
          <article className="glass-panel">
            <span className="review-stat-icon"><Globe2 size={17} /></span>
            <strong>{countries.size}</strong>
            <span>countries explored</span>
          </article>
        </section>

        <section className="review-signature-grid">
          <article className="review-signature-card glass-panel">
            <p className="eyebrow">YOUR GENRE SIGNATURE</p>
            <h2>{topGenre}</h2>
            <p>{topGenreCount
              ? `It appeared across ${topGenreCount} ${topGenreCount === 1 ? "title" : "titles"} in your year.`
              : "Your next story could set the tone."}</p>
          </article>
          <article className="review-highlight-card glass-panel">
            {highestRated ? (
              <>
                <Image src={highestRated.poster} alt={`${highestRated.title} poster`} width={92} height={138} unoptimized />
                <div>
                  <p className="eyebrow">YOUR HIGHEST-RATED STORY</p>
                  <h3><Link href={`/title/${highestRated.id}`}>{highestRated.title}</Link></h3>
                  <strong>{highestRated.rating.toFixed(1)}<small> / 10</small></strong>
                </div>
              </>
            ) : (
              <div>
                <p className="eyebrow">A NOTE FOR NEXT YEAR</p>
                <h3>Your ratings help your yearbook remember what stood out.</h3>
                <Link className="text-button" href="/watched">Explore completed titles <span>→</span></Link>
              </div>
            )}
          </article>
        </section>

        <section className="review-title-section">
          <div className="review-section-heading">
            <div><p className="eyebrow">THE STORIES THAT MADE YOUR YEAR</p><h2>Your {year} collection</h2></div>
            <span>{watched.length} {watched.length === 1 ? "title" : "titles"}</span>
          </div>
          {storyTitles.length ? (
            <div className="review-title-wall">
              {storyTitles.map((title) => (
                <Link className="review-title-card" href={`/title/${title.id}`} key={title.id}>
                  <Image src={title.poster} alt={`${title.title} poster`} width={180} height={270} unoptimized />
                  <span>{title.title}</span>
                  {title.rating > 0 && <small>{title.rating.toFixed(1)} / 10</small>}
                </Link>
              ))}
            </div>
          ) : (
            <div className="review-empty glass-panel">
              <Sparkles size={22} />
              <p>Your yearbook is ready for its first story. Every title you complete will make next January more personal.</p>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

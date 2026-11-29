# Reel Glass: The Complete Feature Spec

A personal movie and series tracker with a liquid glass UI.
Every feature is a checkbox. Delete the lines you don't want, and keep the rest as your build checklist.

**Legend**
- `[ ]` feature you can build or cut
- ⭐ my own addition (a feature I'd add even if you didn't ask)
- 🧱 core feature. Build these first, and the app works without anything else
- *Every field is optional except the title.* If you don't know something, leave it blank and the UI simply hides it.

---

## 0. How to use this document

1. Read sections 1 to 3 to understand the idea, the stack and the data.
2. Go through sections 4 to 18 and strike out what you don't want.
3. Build in the order of the roadmap in section 21. Don't build everything at once.
4. Each time you finish a feature, tick the box. This file becomes your project tracker.

---

## 1. Vision

One place to answer five questions:
1. What do I want to watch? (queue)
2. What am I watching right now? (progress)
3. What have I watched, and what did I think? (diary)
4. What are my favorites? (hearts and rankings)
5. What should I watch tonight? (smart picker)

Design principles:
- **Fast to add.** Adding a title takes 5 seconds, and details can come later.
- **Beautiful to browse.** Posters first, text second.
- **Honest data.** Your ratings and thoughts, not a crowd's.
- **Yours forever.** Everything exportable.

---

## 2. Suggested tech stack (my recommendation)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | You already know Next.js. Server components and route handlers cover frontend and API in one repo. |
| Styling | **Tailwind CSS** + a small CSS file for glass effects | Quick layout, with custom CSS where Tailwind gets awkward. |
| Database | **PostgreSQL** (Supabase or Neon) | Relational data fits: titles, seasons, episodes, lists. |
| ORM | **Prisma** or **Drizzle** | Type-safe queries and easy migrations. |
| Auth | **Auth.js** or **Supabase Auth** | Optional for personal use, but needed to keep the site private. |
| Movie data | **TMDB API** (free key) | Posters, country, language, runtime, seasons, episodes and air dates. |
| Images | Next `<Image>` + TMDB image CDN | Responsive and lazy loaded. |
| Animation | **Framer Motion** | Smooth glass transitions. |
| State/data | **TanStack Query** | Caching and optimistic updates. |
| Validation | **Zod** | One schema for forms and API. |
| Charts | **Recharts** or **visx** | Stats page. |
| Drag and drop | **dnd-kit** | Ranking lists. |
| Hosting | **Vercel** | Free tier is plenty for personal use. |

- [ ] 🧱 Next.js + TypeScript + Tailwind
- [ ] 🧱 Postgres + ORM
- [ ] 🧱 TMDB integration (key stays on the server, never in the browser)
- [ ] Auth (single user is fine)
- [ ] ⭐ PWA so it installs on your phone like an app
- [ ] ⭐ Offline support with a service worker, plus a sync queue when you're back online

> **Mentor note:** Keep your TMDB key in `.env.local` and call TMDB only from route handlers or server components. If the key appears in browser code, anyone can take it.

---

## 3. Data model

Think of three layers: **Title** (the thing), **Entry** (your relationship with it), **Episode progress** (for series).

```ts
type MediaType = "movie" | "series" | "miniseries" | "anime" | "documentary" | "short" | "special" | "other";
type Status = "watchlist" | "watching" | "watched" | "on_hold" | "dropped" | "rewatching";

interface Title {
  id: string;
  tmdbId?: number;           // for auto-fill and refresh
  type: MediaType;
  title: string;
  originalTitle?: string;    // e.g. Korean or Japanese original
  alternateTitles?: string[];
  tagline?: string;
  synopsis?: string;
  releaseDate?: string;      // first release; movies: premiere
  endDate?: string;          // series finale date
  releaseStatus?: "upcoming" | "airing" | "ended" | "cancelled" | "unknown";
  originCountries?: string[];   // production country
  originalLanguage?: string;
  spokenLanguages?: string[];
  subtitleAvailable?: string[];
  runtimeMinutes?: number;   // movie runtime or typical episode length
  genres: string[];
  keywords?: string[];
  ageRating?: string;        // PG-13, TV-MA, etc.
  directors?: string[];
  creators?: string[];       // for series
  cast?: { name: string; role?: string }[];
  composer?: string;
  studio?: string;
  network?: string;          // Netflix, HBO ...
  franchise?: string;        // e.g. Marvel, Harry Potter
  franchiseOrder?: number;   // 1, 2, 3 ...
  basedOn?: string;          // book, true story, game
  posterUrl?: string;
  backdropUrl?: string;
  trailerUrl?: string;
  externalRatings?: { imdb?: number; rottenTomatoes?: number; tmdb?: number; metacritic?: number };
  seasons?: Season[];
}

interface Season {
  number: number;
  name?: string;
  airDate?: string;
  episodes: Episode[];
}

interface Episode {
  number: number;
  title?: string;
  airDate?: string;
  runtimeMinutes?: number;
  synopsis?: string;
}

interface Entry {              // YOUR data
  id: string;
  titleId: string;
  status: Status;
  rating?: number;             // 0–10, allow decimals
  ratingBreakdown?: { story?: number; acting?: number; visuals?: number; sound?: number; emotion?: number; rewatch?: number };
  isFavorite: boolean;         // the heart
  heartRank?: number;          // position in your favorites ranking
  queueRank?: number;          // position in your watch queue
  priority?: "low" | "medium" | "high" | "must";
  addedAt: string;
  addedFrom?: string;          // "TikTok", "friend", "Reddit", "trailer"
  recommendedBy?: string;
  recommendedWhy?: string;
  whyIWantToWatch?: string;
  expectations?: number;       // 1–10 before watching
  startedAt?: string;
  finishedAt?: string;         // "when did I watch it", may be partial or unknown
  watchedDatePrecision?: "exact" | "month" | "year" | "unknown";
  watchedWith?: string[];
  watchedWhere?: string;       // cinema, Netflix, laptop, phone
  watchedFormat?: string;      // subbed, dubbed, 4K
  mood?: string[];             // "cozy", "scary", "crying"
  rewatchCount: number;
  rewatchDates?: string[];
  favoriteThoughts?: string;
  notes?: string;              // free text
  randomThoughts?: string;
  highlights?: string[];       // best moments
  favoriteQuotes?: string[];
  favoriteCharacters?: string[];
  favoriteScenes?: { text: string; timestamp?: string; season?: number; episode?: number }[];
  lowlights?: string[];        // what you disliked
  spoilerNotes?: string;       // hidden behind a blur
  tags: string[];
  customFields?: Record<string, string>;
  droppedAtEpisode?: { season: number; episode: number };
  droppedReason?: string;
  progress?: { season: number; episode: number };
  episodeProgress?: EpisodeProgress[];
}

interface EpisodeProgress {
  season: number;
  episode: number;
  watched: boolean;
  watchedAt?: string;
  rating?: number;
  note?: string;
}
```

---

## 4. Add-title flow

### 4.1 Quick add 🧱
- [ ] 🧱 One input: type a name, press Enter, it's in your watchlist
- [ ] 🧱 Live search against TMDB with poster thumbnails while you type
- [ ] 🧱 Pick a result to auto-fill everything
- [ ] 🧱 Add as plain text with no TMDB match (manual title)
- [ ] ⭐ Global shortcut: press `N` anywhere, and it opens
- [ ] ⭐ Paste a TMDB, IMDb or Letterboxd link and it figures out the title
- [ ] ⭐ Add several titles at once (one per line)
- [ ] ⭐ Duplicate detection ("You already have this one")
- [ ] ⭐ Undo toast after adding

### 4.2 Detailed form (all optional)
**Basic info**
- [ ] 🧱 Type (movie, series, miniseries, anime, documentary, short, special)
- [ ] 🧱 Title, original title, alternate titles
- [ ] 🧱 Release date and release status
- [ ] 🧱 Origin country (multi-select with flags) and original language
- [ ] 🧱 Genres (multi-select) and custom categories
- [ ] 🧱 Runtime (movie) or typical episode length (series)
- [ ] Age rating, tagline, synopsis
- [ ] Director, creator, cast, composer, studio, network
- [ ] Based on (book, true story, game, remake of...)
- [ ] Franchise and order within it

**Series-specific**
- [ ] 🧱 Number of seasons
- [ ] 🧱 Number of episodes (total and per season)
- [ ] 🧱 First air date, last air date, and "still airing" toggle
- [ ] Episode titles and air dates (auto-filled from TMDB)
- [ ] Next episode air date
- [ ] Release schedule (weekly, all at once, batches)
- [ ] Is it a continuation or a spin-off of another title?

**Your side**
- [ ] 🧱 Status
- [ ] 🧱 Poster (auto from TMDB, or upload your own, or paste a URL)
- [ ] 🧱 Your rating, with decimals
- [ ] 🧱 Recommended by (name)
- [ ] 🧱 Why I want to watch it
- [ ] 🧱 When I watched it (exact date, month only, year only, or "don't remember")
- [ ] 🧱 Favorite thoughts, notes, random thoughts, highlights
- [ ] Where I found it (TikTok, friend, ad, Reddit...)
- [ ] Where I watched it, who with, and in what format (sub or dub, 4K)
- [ ] My mood when watching
- [ ] Expectations before watching versus the rating after
- [ ] Tags
- [ ] Custom fields (you define the field name and type)

### 4.3 Smart behavior
- [ ] ⭐ Progressive disclosure: the form starts small and shows "more details" on demand
- [ ] ⭐ Remember the last-used values (e.g. platform)
- [ ] ⭐ Auto-suggest "recommended by" from names you used before
- [ ] ⭐ Auto-suggest tags from earlier titles
- [ ] ⭐ Draft autosave, so closing the form doesn't lose your typing
- [ ] ⭐ Validation with friendly messages (e.g. "finish date can't be before start date")

---

## 5. Statuses and flows

| Status | Meaning |
|---|---|
| Watchlist | Want to watch |
| Watching | In progress (series, or a movie you paused) |
| Watched | Finished |
| On hold | Paused, will return |
| Dropped | Stopped on purpose |
| Rewatching | Watching again |

- [ ] 🧱 Change status with one click from any card
- [ ] 🧱 Marking as watched asks for the date (default: today) and a rating, and both can be skipped
- [ ] 🧱 Status history, so you can see when it moved (watchlist to watching to watched)
- [ ] Dropped asks "at which episode?" and "why?", both optional
- [ ] On-hold items get an optional "remind me in X weeks"
- [ ] Rewatch adds to the rewatch counter and the date list, and keeps the original rating
- [ ] ⭐ Auto-move to *Watched* when the last episode is ticked
- [ ] ⭐ Auto-move to *Watching* when the first episode is ticked
- [ ] ⭐ Stale detection: "You haven't touched this in 60 days. Pause or drop it?"

---

## 6. Series tracking in depth

- [ ] 🧱 Season and episode grid, where each episode is a tickable cell
- [ ] 🧱 "Mark all of season as watched" and "mark up to this episode"
- [ ] 🧱 Progress bar (e.g. S2 E5, 47%)
- [ ] 🧱 "Continue watching" row on the home page
- [ ] Per-episode rating and a short note
- [ ] Per-episode watched date
- [ ] Episode runtime, with a total time left to finish the series
- [ ] "Next up" widget (the next unwatched episode, with its title)
- [ ] Air-date badge ("airs in 3 days") for ongoing series
- [ ] Filler and canon marking (anime)
- [ ] Best and worst episode picks
- [ ] Season ratings, with a graph that shows how the show's quality changed
- [ ] Binge stats (longest session, episodes per day)
- [ ] Skip a season (mark it "didn't watch on purpose")
- [ ] Partial watches. "I watched S1 and S3 only."
- [ ] ⭐ Auto-sync new episodes and seasons from TMDB when they're announced
- [ ] ⭐ "Caught up, waiting for new episodes" state with a notification when one drops
- [ ] ⭐ Track which episodes you rewatched

---

## 7. Lists, queue and rankings

### 7.1 Hearts and favorites
- [ ] 🧱 Heart button on every card
- [ ] 🧱 Favorites page with a poster wall
- [ ] 🧱 **Heart ranking**: drag your favorites into order (#1, #2, #3...)
- [ ] Separate rankings for movies, series and anime
- [ ] Rankings per genre ("my top 10 horror")
- [ ] Rank by decade or year ("best of 2019")
- [ ] Tier list (S, A, B, C, D, F) with drag and drop
- [ ] "Close to my heart" level, a second tier of love for titles that mean something emotionally (a different thing from a high rating)
- [ ] Heart note: one line on why this one matters to you
- [ ] ⭐ Top 3 podium on your profile
- [ ] ⭐ Shareable ranking image to post
- [ ] ⭐ Ranking history (see how #1 changed over time)
- [ ] ⭐ Head-to-head mode: the app shows two titles, you pick one, and rankings build from the picks (Elo-style)

### 7.2 Queue ranking (what to watch next)
- [ ] 🧱 Drag to reorder the watchlist
- [ ] 🧱 Priority levels (low, medium, high, must)
- [ ] Rank by "how excited I am" (1–10)
- [ ] Sort by shortest, longest, newest release, oldest, recommended by someone, or most hyped
- [ ] "Up next" slot, the single title pinned at the top
- [ ] Queue limit warning ("You have 140 titles. That's about 260 hours.")
- [ ] ⭐ Auto-score queue: priority + excitement + age in queue + runtime fit
- [ ] ⭐ Mark titles as "expiring" (leaving Netflix soon) and push them up the queue

### 7.3 Custom lists and collections
- [ ] 🧱 Make any list ("Date night", "Rainy day", "With family")
- [ ] 🧱 Add a title to multiple lists
- [ ] List cover collage from posters
- [ ] Smart lists (auto-filled by rules, e.g. "Korean + under 120 min + unwatched")
- [ ] Franchise or watch-order collections (e.g. Marvel in release order)
- [ ] Private and public lists
- [ ] Year-end "Best of the year" list
- [ ] ⭐ Watch marathon planner, with total time and a suggested schedule

---

## 8. Notes, thoughts and journaling

- [ ] 🧱 Favorite thoughts (short and sweet)
- [ ] 🧱 Notes (longer free text)
- [ ] 🧱 Random thoughts (the messy ones)
- [ ] 🧱 Highlights, with a list of best moments
- [ ] Lowlights, for what didn't work
- [ ] Favorite quotes, scenes and characters
- [ ] Timestamp notes ("1:23:40, that plot twist")
- [ ] Spoiler-blur toggle: hides notes marked as spoilers until you click
- [ ] Markdown support in notes
- [ ] Emoji reactions (😭 😂 🤯 😴)
- [ ] "Before and after" notes: what you expected versus what you felt
- [ ] Mood tracking: how you felt after watching
- [ ] Journal timeline, a chronological feed of every thought you've written
- [ ] "On this day" (what you watched or wrote this day in earlier years)
- [ ] Voice note upload
- [ ] Screenshot attachments
- [ ] ⭐ "Would I recommend it?" (yes, maybe, no) plus who I'd recommend it to
- [ ] ⭐ One-line verdict shown on the card
- [ ] ⭐ Quick reaction presets so you can log a thought in 2 seconds

---

## 9. Recommendations and social info

- [ ] 🧱 "Recommended by" and "why they recommended it"
- [ ] 🧱 People page: everyone who has recommended something to you
- [ ] Per-person stats ("Ali's recommendations: 8 watched, avg rating 7.9")
- [ ] "Recommended by" filter and sort
- [ ] Thank-you tracker (did you tell them you watched it and what you thought?)
- [ ] ⭐ Recommend a title *to* someone, with a note, and track their reaction
- [ ] ⭐ Shared watchlist with a friend or partner
- [ ] ⭐ Overlap finder, titles that are on both of your lists
- [ ] ⭐ Public profile page (optional)

---

## 10. Search, filter, sort

**Search**
- [ ] 🧱 Instant search by title
- [ ] Search inside notes and thoughts
- [ ] Search by actor, director, quote
- [ ] Fuzzy matching (typos allowed)
- [ ] ⭐ Command palette with `Ctrl/Cmd + K` to jump anywhere or run any action

**Filters (combine freely)**
- [ ] 🧱 Status, type, genre, country, language
- [ ] 🧱 Release year or decade
- [ ] 🧱 Rating range
- [ ] Runtime range
- [ ] Platform
- [ ] Recommended by
- [ ] Tags, lists, franchise
- [ ] Watched date range
- [ ] Favorites only
- [ ] "Has notes", "no poster", "missing info"
- [ ] Series: ongoing, ended, caught up
- [ ] Save any filter as a **smart view**

**Sort**
- [ ] 🧱 Recently added, title, release date, my rating, watched date
- [ ] Runtime, heart rank, queue rank, most rewatched, random

**View modes**
- [ ] 🧱 Poster grid
- [ ] List or table (compact, with columns you pick)
- [ ] Calendar view (by watched date or release date)
- [ ] Timeline view
- [ ] Map view (origin countries lit up)
- [ ] Card size slider
- [ ] ⭐ Infinite scroll or pagination, your choice in settings

---

## 11. Discovery and smart picks

- [ ] 🧱 **Tonight's pick**: choose time available and mood, then get a match from your queue
- [ ] 🧱 "Surprise me" (random from your queue)
- [ ] Spin-the-wheel animation for the random pick
- [ ] "Similar to this one" (via TMDB)
- [ ] "Because you loved X" suggestions
- [ ] Trending and upcoming releases, with one-tap add
- [ ] New releases from directors or actors you've favorited
- [ ] "Hidden gems" (rated high by you, low popularity globally)
- [ ] ⭐ Mood-based filter ("I want to cry", "I want to laugh", "I want to be scared")
- [ ] ⭐ "Pick for two" mode that blends two people's tastes
- [ ] ⭐ Decision helper: add 3 candidates and it breaks the tie
- [ ] ⭐ Taste profile ("You love slow-burn thrillers from East Asia")

---

## 12. Stats and insights

**Numbers**
- [ ] 🧱 Total watched (movies, series, episodes)
- [ ] 🧱 Total hours watched, and hours left in the queue
- [ ] 🧱 Average rating and rating distribution
- [ ] Longest and shortest titles watched
- [ ] Most rewatched
- [ ] Watch streak, and longest streak
- [ ] Busiest day, month and weekday
- [ ] First title you ever logged

**Charts**
- [ ] 🧱 Genres (donut)
- [ ] 🧱 Titles per month (bar)
- [ ] Countries (map and bar)
- [ ] Languages
- [ ] Decades
- [ ] Ratings over time (line)
- [ ] Heatmap calendar (like GitHub contributions)
- [ ] Platforms used
- [ ] Runtime buckets
- [ ] Top directors and actors

**Goals and fun**
- [ ] 🧱 Yearly goal with a progress ring
- [ ] Monthly goal
- [ ] Hours goal
- [ ] "Watch a movie from a new country this month" challenges
- [ ] Badges and achievements (e.g. 100 movies, 10 countries, 7-day streak)
- [ ] ⭐ **Year in review**, a "Wrapped"-style story with your top 5, most-watched genre and total hours
- [ ] ⭐ Compare years side by side
- [ ] ⭐ "Your taste in numbers" summary card you can share

---

## 13. Reminders and release tracking

- [ ] 🧱 Upcoming episodes calendar for series you follow
- [ ] 🧱 "Released today" badge on your watchlist
- [ ] Notifications (email or push) for new episodes or seasons
- [ ] Reminders for a movie night you scheduled
- [ ] Reminder for on-hold shows
- [ ] Add to Google Calendar or an `.ics` feed
- [ ] ⭐ Weekly digest ("This week: 3 new episodes, 1 movie released")
- [ ] ⭐ "Leaving soon" alerts for streaming availability

---

## 14. Streaming availability

- [ ] Show where a title can be watched (TMDB provides this, per country)
- [ ] Mark the platforms you subscribe to and filter by "available to me"
- [ ] "Available on my platforms" badge on watchlist cards
- [ ] Rent or buy price hints
- [ ] ⭐ Subscription cost tracker (are you using what you pay for?)

---

## 15. Import, export and safety

- [ ] 🧱 Export everything to JSON
- [ ] 🧱 Export to CSV
- [ ] Import from CSV
- [ ] Import from Letterboxd, IMDb, Trakt, MyAnimeList
- [ ] Export your notes as Markdown files
- [ ] Automatic daily backup
- [ ] Soft delete with a Trash that keeps items for 30 days
- [ ] Undo and redo
- [ ] Edit history per entry
- [ ] ⭐ "Danger zone" with confirmation for anything destructive
- [ ] ⭐ Data stays yours. Delete-account and delete-all buttons.

---

## 16. UI: the liquid glass design system

### 16.1 Visual language
- Dark-first, with a light mode that follows the system setting
- Frosted translucent panels floating over softly moving colored light
- Thin bright rims on glass edges, as if light catches them
- Posters are the hero. Everything else gets out of their way.
- Big, confident typography with generous spacing

### 16.2 Design tokens (starter CSS)

```css
:root {
  --bg: #07070d;
  --glass: rgba(255,255,255,.07);
  --glass-strong: rgba(255,255,255,.15);
  --rim: rgba(255,255,255,.55);
  --text: #f4f3ff;
  --muted: #a6a3c8;
  --accent: #ffb454;
  --accent-2: #ff5c8a;
  --radius-lg: 26px;
  --radius-md: 18px;
  --shadow: 0 18px 50px rgba(0,0,0,.55);
}

.glass {
  position: relative;
  background: linear-gradient(135deg, var(--glass-strong), var(--glass) 45%, var(--glass));
  backdrop-filter: blur(28px) saturate(200%);
  -webkit-backdrop-filter: blur(28px) saturate(200%);
  border-radius: var(--radius-lg);
  box-shadow: inset 0 1px 1px var(--rim), 0 18px 50px rgba(0,0,0,.55);
}

/* Bright rim that fades around the edge */
.glass::before {
  content: "";
  position: absolute; inset: 0; border-radius: inherit; padding: 1px;
  background: conic-gradient(from 210deg, var(--rim), transparent 25%, transparent 55%, var(--rim) 75%, transparent);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  pointer-events: none;
}
```

> **Mentor note:** Glass only looks good when there is something colorful *behind* it. Put 3 blurred, slowly drifting color blobs on the page background (fixed position, `filter: blur(90px)`). Without them, `backdrop-filter` has nothing to blur and the glass looks flat.

### 16.3 Glass techniques (increase in difficulty)
- [ ] 🧱 Backdrop blur + saturation boost
- [ ] 🧱 Inner highlight (`inset` box-shadow) on the top edge
- [ ] 🧱 Gradient rim using a masked pseudo-element (above)
- [ ] 🧱 Animated background color blobs
- [ ] Specular highlight that follows the cursor (a radial gradient positioned from `mousemove`)
- [ ] Tilt effect on poster cards (3D transform, subtle)
- [ ] SVG displacement filter for a true refraction look (Chromium only, so provide a blur fallback)
- [ ] Glass buttons that squish and bounce back when pressed
- [ ] Shimmer sweep across glass on hover
- [ ] Dynamic accent color pulled from the current poster's dominant color
- [ ] Poster-blurred backdrop behind the detail page
- [ ] Film-grain texture overlay at low opacity
- [ ] ⭐ Glass that gets more frosted as you scroll, like a header that thickens

### 16.4 Components
- [ ] 🧱 Floating glass dock navigation (bottom on mobile, side on desktop)
- [ ] 🧱 Poster card (poster, title, year, heart, status chip, rating badge)
- [ ] 🧱 Detail drawer or page (backdrop, poster, info chips, tabs for Overview, Episodes, My Notes)
- [ ] 🧱 Glass modal and slide-over panel
- [ ] 🧱 Glass inputs, selects, toggles, sliders, segmented control
- [ ] 🧱 Toasts with an undo button
- [ ] Rating control (stars, a 1–10 slider, or a dial, your choice in settings)
- [ ] Heart button with a pop and particle animation
- [ ] Progress ring and progress bar
- [ ] Chips and tag input with suggestions
- [ ] Episode grid
- [ ] Drag handles for ranking
- [ ] Skeleton loaders shaped like cards
- [ ] Empty states with friendly illustrations and a call to action
- [ ] Context menu (right click or long-press on a card)
- [ ] Hover preview card (quick info on hover)
- [ ] Carousel rows with scroll snapping

### 16.5 Screens

| Screen | Contents |
|---|---|
| **Home** | Hero spotlight (up next or watching), continue watching, tonight's pick, goal ring, recently watched, new releases from your list |
| **Watchlist** | Grid or list, filters, drag-to-rank, bulk actions |
| **Watching** | Progress cards with next-episode buttons |
| **Watched** | Diary-style grid or list, sort by watched date |
| **Series detail** | Seasons, episode grid, progress, ratings per season |
| **Movie detail** | Facts, my rating, thoughts, highlights, similar titles |
| **Favorites** | Heart-ranked poster wall, tier list mode |
| **Lists** | Custom lists and smart views |
| **Calendar** | Releases and watch history |
| **Stats** | Charts, goals, badges |
| **Journal** | Timeline of all your thoughts |
| **People** | Who recommended what |
| **Discover** | Trending, upcoming, similar, hidden gems |
| **Year in review** | Story-style recap |
| **Settings** | See section 17 |

### 16.6 Motion
- [ ] 🧱 Page transitions that cross-fade, with shared poster transitions into the detail view
- [ ] 🧱 Hover lift on cards
- [ ] Staggered fade-in on grids
- [ ] Spring physics on drag and drop
- [ ] Number count-up animations on stats
- [ ] Confetti when you hit a goal
- [ ] Parallax on the hero backdrop
- [ ] ⭐ Respect `prefers-reduced-motion` and turn animation down when it's set

### 16.7 Responsive and accessible
- [ ] 🧱 Mobile-first layout with a bottom dock
- [ ] 🧱 Keyboard navigation everywhere, with visible focus rings
- [ ] 🧱 Text contrast that stays readable on glass (add a slightly darker tint behind text)
- [ ] Screen-reader labels on icon buttons
- [ ] Touch targets of at least 44px
- [ ] Swipe gestures on mobile (swipe a card right for watched, left for options)
- [ ] ⭐ Fallback for browsers without `backdrop-filter` (solid translucent color)
- [ ] ⭐ A "reduce transparency" setting for readability and performance

---

## 17. Settings and personalization

- [ ] 🧱 Light, dark and system theme
- [ ] Accent color picker
- [ ] Glass intensity slider (blur and opacity)
- [ ] Background style (blobs, poster-blur, solid, custom image)
- [ ] Rating system (10-point, 5-star, 100-point, thumbs, letter grades)
- [ ] Date format and first day of the week
- [ ] Default status for new titles
- [ ] Default view (grid or list) and card size
- [ ] Choose which fields appear in the add form (this is how you "exclude" features from the UI)
- [ ] Custom genres, tags and statuses
- [ ] Spoiler protection on or off
- [ ] Language of the interface
- [ ] Time zone
- [ ] Keyboard shortcut cheat sheet
- [ ] Profile (name, avatar, bio)

---

## 18. Small touches (the "feels expensive" list)

- [ ] Country flag emoji next to origin country
- [ ] "Watched 3 years ago" relative dates, with the exact date on hover
- [ ] Rewatch badge (×2, ×3)
- [ ] "New" badge on freshly released titles
- [ ] Runtime shown as `2h 49m`
- [ ] Poster fallback with a generated gradient and title when no image exists
- [ ] Copy title to clipboard
- [ ] Open on IMDb, TMDB, JustWatch, YouTube trailer
- [ ] Drag a poster image in to upload
- [ ] Bulk select with a floating action bar (move, tag, delete)
- [ ] Remember scroll position when going back
- [ ] Page title shows "Watching: Title S2E4"
- [ ] Animated favicon badge with the count of new releases
- [ ] Easter egg (e.g. Konami code changes the glass tint)
- [ ] Random movie quote in the empty state
- [ ] Greeting based on the time of day
- [ ] Counter animation when adding your 100th title
- [ ] Sound effects (off by default)
- [ ] Haptic feedback on mobile for hearts and ticks

---

## 19. Extra features I'd add

These are my own picks, beyond what you listed:

1. ⭐ **Expectation vs reality chart.** You rate your excitement before watching and your rating after. Over time you'll see which sources of hype you can trust.
2. ⭐ **Regret and gem tracker.** Quickly mark "waste of time" or "hidden gem" to improve future picks.
3. ⭐ **Time budget.** "I have 90 minutes." The app lists everything that fits.
4. ⭐ **Mood journal link.** See which moods match your highest ratings.
5. ⭐ **Country challenge.** A world map you fill in as you watch titles from new countries.
6. ⭐ **Watch-with-friends log.** Remember who you watched what with.
7. ⭐ **Memory cards.** Periodic prompts like "Remember when you watched X? What do you remember most?"
8. ⭐ **Time capsule.** Write a note to future you, hidden until a date you choose.
9. ⭐ **Rating drift.** Re-rate old titles and watch how your taste changes.
10. ⭐ **Taste twin finder.** Compare your ratings to a friend's.
11. ⭐ **Franchise watch-order helper.** Release order versus chronological order.
12. ⭐ **Content notes.** Optional flags (violence, jump scares) so you can plan around them.
13. ⭐ **Cinema ticket log.** Where, when, seat and price for movies seen in theaters.
14. ⭐ **Pocket mode.** A one-hand layout for adding titles quickly from your phone.
15. ⭐ **Share card.** Make a pretty glass image of any title with your rating and favorite line.

---

## 20. Pages and routes (Next.js App Router)

```
/                       Home
/watchlist              Watchlist
/watching               Watching
/watched                Watched
/favorites              Hearts and rankings
/lists                  All lists
/lists/[id]             One list
/title/[id]             Movie or series detail
/title/[id]/episodes    Episode tracker (or a tab)
/calendar               Releases and history
/stats                  Charts and goals
/journal                Notes timeline
/people                 Recommenders
/discover               Trending and suggestions
/review/[year]          Year in review
/settings               Settings
/api/search             TMDB search proxy
/api/title/[tmdbId]     TMDB details proxy
/api/entries            CRUD for your entries
/api/export             Download your data
```

Suggested database tables: `titles`, `seasons`, `episodes`, `entries`, `episode_progress`, `lists`, `list_items`, `people`, `tags`, `entry_tags`, `status_history`, `goals`, `settings`.

---

## 21. Build roadmap (do it in this order)

**Phase 1: Foundation (week 1)**
1. Create the Next.js app, set up Tailwind, and add the glass CSS and animated background.
2. Set up the database and the `titles` and `entries` tables.
3. Build the add form (title, type, status) and the poster grid.
4. Add status changes and delete.

**Phase 2: Make it real (week 2)**
5. Connect TMDB search with auto-fill and posters.
6. Add the full set of fields (country, rating, recommender, why, thoughts, dates).
7. Build the detail drawer.
8. Add filters, sort and search.

**Phase 3: Series (week 3)**
9. Import seasons and episodes from TMDB.
10. Build the episode grid with progress and "continue watching".
11. Add dropped-at-episode and on-hold behavior.

**Phase 4: Love and rankings (week 4)**
12. Hearts, the favorites page and drag-to-rank.
13. Queue ranking and priorities.
14. Custom lists.

**Phase 5: Insight (week 5)**
15. Stats page and goals.
16. Tonight's pick and discover.
17. Calendar and release reminders.

**Phase 6: Polish**
18. Cursor highlights, tilt, shared transitions, the PWA.
19. Export and import, trash and backups.
20. Year in review and the small touches.

> **Mentor note:** Resist the urge to build all the fields on day one. Get one title saved and displayed end to end first (form, API, database, card). Every later feature is a variation on that loop, and you'll learn far more by finishing a thin slice than by starting ten big ones.

---

## 22. Things to decide early (they're painful to change later)

1. **One table or two for titles and your entries?** Use two (`titles` and `entries`). Then a title's facts and your opinions can change independently.
2. **Partial dates.** "I watched it sometime in 2019" is common. Store the date plus a precision field (`exact`, `month`, `year`, `unknown`).
3. **Rating scale.** Store ratings as a 0–10 decimal internally, and convert for display if you offer stars.
4. **Manual vs TMDB titles.** Allow titles with no `tmdbId` from day one.
5. **Ranking storage.** Store a `rank` integer per list and renumber on drop. For large lists, look up fractional indexing so you don't rewrite every row.
6. **Episodes.** Fetch and store episodes only when you start tracking a series. Don't load hundreds of rows for every watchlist item.
7. **Images.** Store only the TMDB image path, not the full URL, so you can change sizes later.
8. **Single user or multi-user?** Add a `userId` column to everything now, even if you're the only user, so you don't have to migrate later.

---

## 23. Attribution

If you use TMDB's API, their terms require showing their logo and this notice somewhere in your app (the Settings or About page is fine):
*"This product uses the TMDB API but is not endorsed or certified by TMDB."*

---

*Delete anything you don't want, build in phases, and tick boxes as you go. If you get stuck on a feature, I'm happy to walk you through it step by step instead of handing over the code.*

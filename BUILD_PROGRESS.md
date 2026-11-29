# Reel Glass Build Progress

Last updated: 2026-11-27

## Protocol

- Primary requirements: `REEL-GLASS-SPEC.md`
- Agent execution instructions: `FOR_AGENT.md`
- Work in phases and update this file at the end of every phase.
- Do not mark a feature complete until it is implemented, type-safe, tested, and documented.

## Environment

- Framework: Next.js 16 App Router / React 19 / TypeScript
- Database: Supabase PostgreSQL
- External metadata: TMDB
- Styling: Tailwind CSS plus reusable liquid-glass CSS
- Supabase schema: applied
- Supabase RLS and grants: applied

## Phase 1 — Foundation

### Completed

- [x] Next.js and TypeScript application shell
- [x] Liquid-glass design system and animated background
- [x] Desktop and mobile navigation
- [x] Core route structure
- [x] Supabase PostgreSQL title and entry schema
- [x] Supabase RLS and table/sequence grants migration
- [x] TMDB search and title detail server proxies
- [x] Manual title form
- [x] TMDB live title auto-add API
- [x] JSON export endpoint
- [x] PWA manifest and offline shell
- [x] Live database read/write verification

### In progress
-- [ ] Replace remaining presentation/seed surfaces with live Supabase data
-- [ ] Add title editing and safe deletion
-- [ ] Finish Supabase user ownership in every mutation
-- [ ] Add episode import and progress persistence
-- [ ] Add custom list CRUD
-- [ ] Add ranking and reorder persistence
-- [ ] Replace remaining fake statistics and discovery content
-- [ ] Add import adapters and notifications

### Phase 1 validation

- [x] `npm run build` passes
- [x] `npm run lint` passes with only remote `<img>` optimization warnings
- [x] Supabase reads/writes verified
- [x] TMDB live search verified
- [x] Supabase Auth sign-in, callback, and route proxy implemented

## Phase 2 — Complete Tracking

### Add-title UX

- [x] TMDB/manual search is separated from personal entry details
- [x] Status choices include Watchlist, Watching, Watched, On hold, Dropped, and Rewatching
- [x] Entry fields adapt to the selected status in both TMDB and manual add flows
- [x] TMDB and manual entry forms include rating, priority, excitement, watched date, platform, format, people, moods, tags, thoughts, highlights, lowlights, and spoiler notes
- [ ] Add draft autosave
- [ ] Add duplicate detection before saving
- [ ] Add undo toast for new entries

### Completed

- [x] Zod title input validation
- [x] Authenticated mutation access-token handling
- [x] Fixed personal UUID removed from title and entry writes
- [x] Live watchlist, watched, watching, and favorites queries
- [x] Live dashboard counts and tonight's candidate selection
- [x] Immediate favorite and status mutations on title cards
- [x] Live title detail page
- [x] Live journal entries
- [x] Live people/recommender aggregation
- [x] Live calendar data
- [x] Live statistics and genre aggregation
- [x] Live discovery candidates
- [x] Supabase custom-list creation and list-item APIs
- [x] Sign-out flow

## Phase 3 — Series Tracking

### Completed

- [x] TMDB season and episode import in episode tracker
- [x] Episode grid
- [x] Episode watched toggles
- [x] Mark season watched
- [x] Episode progress persisted to `episode_progress`
- [x] Automatic watched/watching/watchlist status based on episode progress

## Live verification

- [x] Protected `/` route redirects unauthenticated users to `/login`
- [x] `/login` returns HTTP 200
- [x] `/stats` redirects unauthenticated users to `/login`
- [x] `/api/search?q=oppenheimer` returns live TMDB results
- [x] Production build passes
- [x] Final lint pass passes with zero errors

## Authentication note

- Supabase Auth routes are implemented.
- A Supabase Auth account must exist for the user to sign in.
- Create the account through Supabase Authentication or a signup flow before normal authenticated use.
- The app intentionally redirects unauthenticated users and no longer uses the temporary fixed user ID for title writes.

## Remaining work

- [x] Tightened authenticated-only RLS SQL applied in Supabase
- [ ] Verified signup/reset-password end-to-end
- [ ] Letterboxd/IMDb/Trakt/MyAnimeList import adapters
- [ ] Web push, email, and release notifications
- [x] Tier lists and ranking history
- [ ] Full Recharts dashboard
- [x] Streaming provider preferences and availability filtering
- [ ] PWA icons and install polish
- [ ] Markdown, voice, screenshot, and spoiler journal features

## Phase 4 — Personalization

### Completed

- [x] Favorites poster wall
- [x] Heart drag-and-drop ranking
- [x] Queue drag-and-drop ranking
- [x] Ranking history API and UI
- [x] Tier list placement UI
- [x] Custom list creation
- [x] Custom list edit, privacy, and delete
- [x] Custom list item remove
- [x] Custom list detail routes
- [x] Priority and status controls on title cards

### Validation

- [x] `npm run build` passes
- [x] `npm run lint` passes with no errors
- [x] `/api/lists/[id]` supports edit and delete
- [x] `/api/rankings` supports history read/write

### Database action

- Run the updated [schema.sql](/c:/Coding/Personal%20Projects/Blao%20Blao/vespera/supabase/schema.sql) and [rls.sql](/c:/Coding/Personal%20Projects/Blao%20Blao/vespera/supabase/rls.sql) so the `ranking_history` table and policy exist.

## Phase 5 — Intelligence and Analytics

### Completed

- [x] Recharts rating distribution, monthly completions, and rating timeline
- [x] Genre, country, language, decade, runtime, director, and cast charts
- [x] Average rating, watch streaks, longest streak, busiest day/month/weekday
- [x] Longest/shortest titles, queue hours, first logged title, and rewatch history
- [x] Annual title/hour goal progress and monthly title pace
- [x] Tonight's pick filtered by mood and runtime, with a working shuffle
- [x] Server-side TMDB trending, upcoming, and recommendations endpoints
- [x] One-tap add from discovery and region-specific streaming providers
- [x] TMDB attribution notice

### Remaining

- [x] Calendar heatmap, badges, and monthly country challenges
- [x] Subscription preferences and filtering by services the user has
- [ ] In-app release and episode reminders (email integration excluded by user request)

### Validation

- [x] `npm run build` passes
- [x] `npm run lint` passes with no errors (existing remote-image warnings remain)
- [x] Live discovery/provider smoke test (trending, upcoming, recommendations, and US providers)
- [x] `npm run build` passes after calendar and statistics extras
- [x] `npm run lint` passes after calendar, statistics, and streaming preference updates (11 existing remote-image warnings)

## Continuing build — 2026-11-27

### Completed

- [x] Supabase signup and password-reset UI
- [x] Authenticated title editing API
- [x] Authenticated title deletion API
- [x] Full detail editor modal
- [x] Drag-and-drop watchlist queue ranking
- [x] Drag-and-drop favorites heart ranking
- [x] JSON and CSV export controls
- [x] CSV import route
- [x] Live custom-list detail page
- [x] Live list cards linked to list details
- [x] Tightened RLS migration file prepared
- [x] Tightened authenticated-only RLS migration applied
- [x] Persistent appearance, rating, status, and yearly goal settings
- [x] Confirmed delete-all library API
- [x] Live year-in-review calculations
- [x] Share recap support
- [x] Custom list item removal
- [x] Status history persistence on status changes

### Validation

- [x] `npm run build` passes
- [x] `npm run lint` passes with no errors

### Requires Supabase SQL Editor run

- Re-run [rls.sql](/c:/Coding/Personal%20Projects/Blao%20Blao/vespera/supabase/rls.sql) after confirming the tightened authenticated-only policies match the project's auth setup.

### Next implementation tasks

1. Implement in-app release and episode reminders; external email setup is intentionally excluded.
2. Verify authentication end-to-end with a real user account.
3. Finish Phase 6 accessibility, responsive, and offline polish.

## Known issues

- Audit remaining presentation pages for seed fallbacks.
- `<img>` lint warnings remain for remote poster URLs.
- Web notifications and external import adapters are not configured.
- Authentication is implemented, but a full real-account sign-in flow has not been re-verified in this session.

## Verification commands

- `npm run lint`
- `npm run build`
- `npm run dev`

## Liquid Glass visual refinement — 2026-11-27

### Completed

- [x] Obsidian cinema canvas with amber, indigo, crimson, and cyan ambient lighting
- [x] Low-opacity film-grain overlay
- [x] Reusable translucent glass panels with specular rims, inset sheen, and layered shadows
- [x] Cursor-following lens highlights on panels, controls, navigation, and poster frames
- [x] Floating desktop glass dock with a styled active-state capsule
- [x] Framer Motion glass capsules for watchlist, watched, and favorite filters
- [x] Frosted add-title and modal surfaces, including TMDB and manual entry states
- [x] Poster bezel, floating rating/status surfaces, hover lift, and poster-color glow
- [x] Persistent Reduce Transparency setting
- [x] Reduced-motion, focus-ring, and backdrop-filter fallback styling

### Validation

- [x] `npm run build` passes after the visual changes
- [x] `npm run lint` passes with existing remote `<img>` optimization warnings only
- [x] Sign-in glass screen screenshot reviewed at desktop and mobile viewport sizes

### Remaining visual follow-up

- [ ] Review authenticated dashboard in browser after sign-in
- [ ] Consider replacing remaining remote poster `<img>` elements with optimized image handling

## Performance and status-aware add flow — 2026-11-27

### Completed

- [x] Home dashboard library content is server-rendered and streamed behind a Suspense fallback
- [x] Home dashboard uses a narrow Supabase select instead of loading full title/entry records
- [x] General library reads select only fields used by the app
- [x] Poster cards lazy-load and request smaller TMDB image sizes
- [x] Pointer lens updates are throttled to animation frames
- [x] Ambient background animation and mobile glass blur work are reduced
- [x] Removed unused global mono font and Framer Motion dependency from the shared app shell
- [x] Service worker caches only a generic offline page, not authenticated API/page responses
- [x] Watched adds show rating/date/journal fields; watchlist adds show priority/recommendation fields
- [x] Watching, rewatching, on-hold, and dropped states show relevant fields in both add flows

### Validation

- [x] `npm run build` passes; home is partially prerendered with streamed data
- [x] `npm run lint` passes with existing remote-image warnings

## Phase 5 extras — 2026-11-27

### Completed

- [x] Year activity heatmap with per-day title details
- [x] Library milestone badges and monthly new-country challenge
- [x] Month-navigable calendar for watched dates and watchlist release dates
- [x] Saved streaming region and service preferences
- [x] Filter title availability to saved streaming services in Discover

### Validation

- [x] `npm run build` passes
- [x] `npm run lint` passes with 11 existing remote-image warnings and no errors

### Remaining

- [ ] In-app release/episode reminders; push/email integrations are intentionally excluded

## User-reported UI repair — 2026-11-27

### Completed

- [x] Watchlist movie/series/favorite filters and sorting now change the displayed titles
- [x] Watchlist status and favorite updates refresh the library and show request errors
- [x] Home hero Add Title opens the shared add flow; Continue opens the title or episode tracker
- [x] Home search searches titles and library metadata and is usable on mobile
- [x] Tonight's mood picks use saved genres, moods, tags, and time budgets with a clear no-match state
- [x] Vespera branding is visible on the home page
- [x] Stats cards and chart headings wrap at responsive breakpoints instead of colliding

### Validation

- [x] `npm run build` passes
- [x] `npm run lint` passes with 11 existing remote-image warnings and no errors

### User preference

- Email setup/integration is intentionally excluded.

## Library UI and progress repair — 2026-11-27

### Completed

- [x] Episode tracker loads saved watched states, persists percentage and status, reports save errors, and uses compact responsive episode cards
- [x] Watching cards show actual episode counts and progress instead of sample episode text and default percentages
- [x] Continue actions open the title detail or episode tracker
- [x] Watched page year filters and sorting use the user's actual watched dates and title data
- [x] Watched status changes record a completion date when none is provided
- [x] Title detail Favorite, Edit, Episodes, My Notes, and Activity controls are functional
- [x] Favorites category filters and sorting update the poster grid
- [x] Drag ranking uses a grid strategy and keeps drag handles away from title text
- [x] Tier list uses poster thumbnails and saves placements per signed-in user in local browser storage
- [x] Discover's Tonight's Pick links to its title page and the responsive layout avoids internal control collisions
- [x] Request-time Supabase library reads use Next.js `connection()` to avoid prerendering current-time errors

### Validation

- [x] `npm run lint` passes with 11 existing remote-image warnings and no errors
- [x] `npm run build` passes
- [x] Authenticated browser checks confirmed saved episode progress, Watching links, title tabs, favorite filters, and Discover results
- [x] Mobile episode tracker checked at 390px viewport width

### Supabase verification

- Ranking history is now applied in Supabase; the `public.ranking_history` table and owner-only policy were verified in the connected Vespera project.

## Journal, settings, and watched-date precision — 2026-11-28

### Completed

- [x] Series detail editor dialogs stay within the viewport and scroll without overlapping controls
- [x] Added watched-language capture to add and edit flows
- [x] Watched dates support exact day, month/year, year only, and unknown
- [x] Journal filters, entry navigation, notes, highlights, lowlights, and tags are functional
- [x] Removed the unimplemented light/system theme options; dark remains the saved theme
- [x] Activity and journal display watched dates using their saved precision
- [x] Calendar and daily heatmap do not assign partial dates to a specific day
- [x] Statistics month/year totals respect the precision the user recorded
- [x] Added local ranking-history migration; verified the remote table and RLS policy

### Validation

- [x] `npm run lint` passes with 10 existing remote-image warnings and no errors
- [x] `npx tsc --noEmit` passes
- [x] `npm run build` passes

### Browser verification note

- The previous authenticated browser tab was no longer available in this session, so interactive browser smoke tests were not repeated.

## Add-title modal redesign — 2026-11-28

### Completed

- [x] Expanded the add dialog and restyled it to match Vespera's glass visual system
- [x] Added clear search, manual-entry, and journal-entry headings and descriptions
- [x] Reordered manual entry so title information comes before personal tracking fields
- [x] Improved search results, manual-add action, empty state, loading state, and visible search errors
- [x] Made the manual-entry form and action buttons responsive and easier to scan
- [x] Reset the add flow when opened/closed and cancel stale catalog search requests

### Validation

- [x] `npm run lint` passes with 10 existing remote-image warnings and no errors
- [x] `npx tsc --noEmit` passes
- [x] `npm run build` passes
- [x] Local `/login` route responds with HTTP 200
- [ ] Add dialog could not be visually checked in an authenticated session in this run

## Journal sidebar navigation — 2026-11-28

### Completed

- [x] Changed the left-side title list to keyboard-accessible links that jump to each matching journal entry
- [x] Improved title-name legibility, active-entry indication, and hover feedback

### Validation

- [x] `npm run lint` passes with 10 existing remote-image warnings and no errors
- [x] `npx tsc --noEmit` passes
- [x] `npm run build` passes
- [ ] Journal interaction could not be browser-tested because the available browser session is signed out

## Status history and personal dashboard — 2026-11-28

### Completed

- [x] Added canonical status transitions with append-only status history and viewing sessions
- [x] Added bulk status changes, status undo, archive/restore, and Close to My Heart
- [x] Kept Close to My Heart separate from favorites and personal ratings
- [x] Added journal-wide search and title/date/type/mood/tag/spoiler filters
- [x] Added data-backed dashboard metrics and configurable widget visibility/order
- [x] Updated yearly recap and analytics to use viewing-session data
- [x] Preserved optional entry fields when Add Title updates an existing library entry
- [x] Validated start dates and synchronized supplied start dates with the relevant viewing session
- [x] Updated `ReelTitle` and library reads to expose recorded start dates
- [x] Applied the additive history/session/Close to My Heart migration to the connected Supabase project; owner-only read access and service-role mutation flow were verified

### Validation

- [x] `npx tsc --noEmit` passes
- [x] `npm run build` passes
- [x] `npm run lint` passes with 10 existing remote-image optimization warnings and no errors
- [ ] Authenticated status, undo, bulk, archive, journal search, and dashboard interactions still need browser verification

### Known limitation

- The available browser session is signed out, so authenticated feature interactions were not exercised in this validation run.

## Dashboard persistence and journal navigation — 2026-11-28

### Completed

- [x] Dashboard widget order and visibility now save automatically after each change
- [x] Saved widget orders retain valid existing order and append newly introduced widgets instead of resetting
- [x] Dashboard shows save progress, confirms success, and exposes retry after a save error
- [x] Journal sidebar entries explicitly scroll to and highlight their matching journal cards
- [x] Journal sidebar dates respect saved watched-date precision and use compact responsive labels
- [x] Improved journal sidebar focus visibility and mobile item sizing

### Validation

- [x] `npx tsc --noEmit` passes
- [x] `npm run build` passes
- [x] `npm run lint` passes with 10 existing remote-image optimization warnings and no errors
- [ ] Dashboard persistence and journal navigation still need authenticated browser verification because the shared browser is signed out

## Journal entry selection and alignment — 2026-11-28

### Completed

- [x] Journal left panel now selects one entry and replaces the main detail view instead of only highlighting while all entries remain visible
- [x] Reworked journal detail card into a poster/content layout with aligned, responsive note sections
- [x] Sidebar date labels remain compact while the selected entry clearly distinguishes watched dates from added dates
- [x] Journal entry selector uses accessible buttons with active/pressed state

### Validation

- [x] `npx tsc --noEmit` passes
- [x] `npm run build` passes
- [x] `npm run lint` passes with 10 existing remote-image optimization warnings and no errors
- [ ] Post-change authenticated interaction and viewport review still need browser verification

## January-only yearly yearbook — 2026-11-28

### Completed

- [x] The previous calendar year's recap is available only from January 1 through January 31
- [x] The dashboard recap promotion is hidden outside January; the current-year goal remains available
- [x] Direct recap URLs outside the January window or for a different year return not found
- [x] Added an authenticated development-only `?preview=1` override for testing the yearbook outside January
- [x] Replaced the basic recap summary with a yearbook-style hero, session metrics, genre signature, highest-rated title, share action, and poster collection
- [x] Recap availability is checked at request time

### Validation

- [x] `npx tsc --noEmit` passes
- [x] `npm run build` passes
- [x] `npm run lint` passes with 10 existing remote-image optimization warnings and no errors
- [x] January 1 and January 31 are available; February 1 and December 31 are unavailable
- [ ] Visual recap review must wait until the January availability window or an authenticated preview environment

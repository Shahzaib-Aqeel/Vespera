# Vespera

Vespera is a personal watch journal for movies, TV series, and anime. Track viewing status, ratings, watch history, favorites, lists, goals, reviews, journals, rankings, and personalized collections.

## Features

- Movie and series discovery powered by TMDB
- Watchlist, watching, watched, archive, and favorite collections
- Episode tracking and rewatch history
- Ratings, journal notes, quotes, scenes, moods, and watched-date details
- Custom lists, rankings, close-to-heart titles, and yearly recap stats
- Supabase authentication and per-user data storage
- Progressive web app support

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Supabase
- TMDB API
- Tailwind CSS

## Local Setup

Requirements:

- Node.js 20 or newer
- A Supabase project
- A TMDB API key or read access token

Install dependencies:

```bash
npm install
```

Copy the environment template and add your credentials:

```bash
cp .env.example .env.local
```

Configure the Supabase schema and migrations in your project from the files in `supabase/`, then start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

```text
TMDB_API_KEY=
TMDB_READ_TOKEN=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
```

Keep server-only credentials out of browser code and never commit `.env.local`.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Database

The SQL setup files live in `supabase/`:

- `schema.sql` defines the core tables
- `rls.sql` defines row-level security policies
- `migrations/` contains incremental schema changes

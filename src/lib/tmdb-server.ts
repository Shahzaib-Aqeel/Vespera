export async function tmdbRequest(path: string, searchParams?: URLSearchParams) {
  const key = process.env.TMDB_API_KEY;
  const token = process.env.TMDB_READ_TOKEN;
  if (!key && !token) {
    return { ok: false as const, status: 503, error: "TMDB credentials are not configured" };
  }

  const params = new URLSearchParams(searchParams);
  params.set("language", "en-US");
  if (key) params.set("api_key", key);
  try {
    const response = await fetch(`https://api.themoviedb.org/3/${path}?${params}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      return { ok: false as const, status: 502, error: "TMDB request failed" };
    }
    return { ok: true as const, data: await response.json() as Record<string, unknown> };
  } catch {
    return { ok: false as const, status: 502, error: "Could not connect to TMDB" };
  }
}

export function tmdbTitle(item: Record<string, unknown>) {
  return {
    id: Number(item.id),
    mediaType: item.media_type === "tv" || item.name ? "tv" : "movie",
    title: String(item.title ?? item.name ?? "Untitled"),
    year: String(item.release_date ?? item.first_air_date ?? "").slice(0, 4),
    poster: item.poster_path ? `https://image.tmdb.org/t/p/w342${item.poster_path}` : null,
    backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w780${item.backdrop_path}` : null,
    synopsis: String(item.overview ?? ""),
    rating: Number(item.vote_average ?? 0),
    genres: Array.isArray(item.genre_ids) ? item.genre_ids.map(Number) : [],
  };
}

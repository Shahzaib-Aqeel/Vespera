import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return Response.json({ results: [] });
  }

  const key = process.env.TMDB_API_KEY;
  const token = process.env.TMDB_READ_TOKEN;
  if (!key && !token) {
    return Response.json(
      { error: "TMDB credentials are not configured" },
      { status: 503 },
    );
  }

  const params = new URLSearchParams({ query, include_adult: "false", language: "en-US" });
  if (key) params.set("api_key", key);
  const response = await fetch(`https://api.themoviedb.org/3/search/multi?${params}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    return Response.json({ error: "TMDB search failed" }, { status: 502 });
  }

  const payload = await response.json();
  return Response.json({
    results: (payload.results ?? []).slice(0, 12).map((item: Record<string, unknown>) => ({
      id: item.id,
      mediaType: item.media_type,
      title: item.title ?? item.name,
      originalTitle: item.original_title ?? item.original_name,
      year: String(item.release_date ?? item.first_air_date ?? "").slice(0, 4),
      poster: item.poster_path
        ? `https://image.tmdb.org/t/p/w342${item.poster_path}`
        : null,
      synopsis: item.overview,
    })),
  });
}

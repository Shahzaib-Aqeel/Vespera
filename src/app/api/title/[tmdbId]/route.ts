import { NextRequest } from "next/server";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ tmdbId: string }> },
) {
  const { tmdbId } = await context.params;
  const key = process.env.TMDB_API_KEY;
  const token = process.env.TMDB_READ_TOKEN;
  if (!key && !token) {
    return Response.json(
      { error: "TMDB credentials are not configured" },
      { status: 503 },
    );
  }

  const mediaType = _request.nextUrl.searchParams.get("type") === "tv" ? "tv" : "movie";
  const params = new URLSearchParams({ language: "en-US", append_to_response: "external_ids,credits,videos" });
  if (key) params.set("api_key", key);
  const response = await fetch(`https://api.themoviedb.org/3/${mediaType}/${tmdbId}?${params}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    return Response.json({ error: "TMDB title details failed" }, { status: 502 });
  }
  return Response.json(await response.json());
}

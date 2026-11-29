import { tmdbRequest, tmdbTitle } from "@/lib/tmdb-server";

export async function GET() {
  const result = await tmdbRequest("movie/upcoming", new URLSearchParams({ region: "US" }));
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  const results = Array.isArray(result.data.results)
    ? result.data.results.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
      .map((item) => tmdbTitle({ ...item, media_type: "movie" }))
    : [];
  return Response.json({ results });
}

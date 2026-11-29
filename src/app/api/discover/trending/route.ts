import { tmdbRequest, tmdbTitle } from "@/lib/tmdb-server";

export async function GET() {
  const result = await tmdbRequest("trending/all/week");
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  const results = Array.isArray(result.data.results)
    ? result.data.results.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
      .map(tmdbTitle)
    : [];
  return Response.json({ results });
}

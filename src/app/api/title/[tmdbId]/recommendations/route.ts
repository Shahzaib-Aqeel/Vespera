import { NextRequest } from "next/server";
import { tmdbRequest, tmdbTitle } from "@/lib/tmdb-server";

export async function GET(request: NextRequest, context: { params: Promise<{ tmdbId: string }> }) {
  const { tmdbId } = await context.params;
  if (!/^\d+$/.test(tmdbId)) return Response.json({ error: "Invalid TMDB title ID" }, { status: 400 });
  const type = request.nextUrl.searchParams.get("type") === "tv" ? "tv" : "movie";
  const result = await tmdbRequest(`${type}/${tmdbId}/recommendations`);
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  const results = Array.isArray(result.data.results)
    ? result.data.results.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
      .map((item) => tmdbTitle({ ...item, media_type: type }))
    : [];
  return Response.json({ results });
}

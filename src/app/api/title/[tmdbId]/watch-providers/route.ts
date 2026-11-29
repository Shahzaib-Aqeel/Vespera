import { NextRequest } from "next/server";
import { tmdbRequest } from "@/lib/tmdb-server";

export async function GET(request: NextRequest, context: { params: Promise<{ tmdbId: string }> }) {
  const { tmdbId } = await context.params;
  if (!/^\d+$/.test(tmdbId)) return Response.json({ error: "Invalid TMDB title ID" }, { status: 400 });
  const type = request.nextUrl.searchParams.get("type") === "tv" ? "tv" : "movie";
  const region = (request.nextUrl.searchParams.get("region") ?? "US").toUpperCase();
  if (!/^[A-Z]{2}$/.test(region)) return Response.json({ error: "Region must be a two-letter country code" }, { status: 400 });
  const result = await tmdbRequest(`${type}/${tmdbId}/watch/providers`);
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  const regions = result.data.results && typeof result.data.results === "object"
    ? result.data.results as Record<string, Record<string, unknown>>
    : {};
  const country = regions[region];
  if (!country) return Response.json({ region, link: null, providers: [] });
  const providers = ["flatrate", "free", "ads", "rent", "buy"].flatMap((category) => {
    const values = country[category];
    if (!Array.isArray(values)) return [];
    return values.map((provider) => {
      const item = provider as Record<string, unknown>;
      return {
        id: Number(item.provider_id),
        name: String(item.provider_name ?? "Provider"),
        logo: item.logo_path ? `https://image.tmdb.org/t/p/w92${item.logo_path}` : null,
        category,
      };
    });
  });
  return Response.json({ region, link: country.link ?? null, providers });
}

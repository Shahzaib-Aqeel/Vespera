import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const format = request.nextUrl.searchParams.get("format") ?? "json";
  const { data, error } = await supabaseAdmin
    ?.from("entries")
    .select("*, titles(*)")
    .eq("user_id", userId)
    .order("added_at", { ascending: false }) ?? { data: null, error: new Error("Supabase is not configured") };
  if (error) return Response.json({ error: error.message }, { status: 500 });

  if (format === "csv") {
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = (data ?? []).map((entry) => {
      const title = entry.titles as Record<string, unknown>;
      return [
        title.title,
        title.type,
        title.release_date,
        entry.status,
        entry.rating,
        entry.is_favorite,
        entry.priority,
        entry.recommended_by,
        entry.finished_at,
        entry.favorite_thoughts,
        entry.notes,
      ].map(escape).join(",");
    });
    const header = [
      "title","type","release_date","status","rating","is_favorite","priority","recommended_by","finished_at","favorite_thoughts","notes",
    ].join(",");
    return new Response([header, ...rows].join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="vespera-library.csv"',
      },
    });
  }

  return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), entries: data }, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="vespera-library.json"',
    },
  });
}

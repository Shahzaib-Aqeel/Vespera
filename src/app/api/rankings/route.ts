import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ history: [] });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const type = request.nextUrl.searchParams.get("type") ?? "heart";
  const { data, error } = await supabaseAdmin
    .from("ranking_history")
    .select("*, titles(id,title,poster_url)")
    .eq("user_id", userId)
    .eq("ranking_type", type)
    .order("recorded_at", { ascending: false })
    .limit(100);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ history: data });
}

export async function POST(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body = await request.json();
  if (!Array.isArray(body.ranking) || !body.ranking.length) {
    return Response.json({ error: "Ranking is required" }, { status: 400 });
  }
  const rankingType = body.type === "queue" ? "queue" : "heart";
  const rows = body.ranking.map((item: { titleId: string; rank: number }) => ({
    user_id: userId,
    ranking_type: rankingType,
    title_id: item.titleId,
    rank: Number(item.rank),
  }));
  const { error } = await supabaseAdmin.from("ranking_history").insert(rows);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ recorded: rows.length }, { status: 201 });
}

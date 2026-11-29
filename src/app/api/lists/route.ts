import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ lists: [], configured: false });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { data, error } = await supabaseAdmin
    .from("lists")
    .select("*, list_items(*, titles(*))")
    .eq("user_id", userId)
    .order("name");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ lists: data });
}

export async function POST(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body = await request.json();
  if (!String(body.name ?? "").trim()) {
    return Response.json({ error: "List name is required" }, { status: 400 });
  }
  const { data, error } = await supabaseAdmin
    .from("lists")
    .insert({
      user_id: userId,
      name: body.name.trim(),
      description: body.description?.trim() || null,
      private: body.private !== false,
      cover_posters: body.coverPosters ?? [],
    })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ list: data }, { status: 201 });
}

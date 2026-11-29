import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  if (!body.titleId) return Response.json({ error: "Title id is required" }, { status: 400 });
  const { data: list } = await supabaseAdmin.from("lists").select("id").eq("id", id).eq("user_id", userId).single();
  if (!list) return Response.json({ error: "List not found" }, { status: 404 });
  const { data, error } = await supabaseAdmin
    .from("list_items")
    .upsert({ list_id: id, title_id: body.titleId, rank: body.rank ?? 0 }, { onConflict: "list_id,title_id" })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ item: data }, { status: 201 });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  const titleId = request.nextUrl.searchParams.get("titleId");
  if (!titleId) return Response.json({ error: "Title id is required" }, { status: 400 });
  const { data: list } = await supabaseAdmin
    .from("lists")
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!list) return Response.json({ error: "List not found" }, { status: 404 });
  const { error } = await supabaseAdmin
    .from("list_items")
    .delete()
    .eq("list_id", id)
    .eq("title_id", titleId);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ deleted: true });
}

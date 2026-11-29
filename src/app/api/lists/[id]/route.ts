import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  const changes: Record<string, unknown> = {};
  if (body.name !== undefined) changes.name = String(body.name).trim();
  if (body.description !== undefined) changes.description = body.description;
  if (body.private !== undefined) changes.private = Boolean(body.private);
  if (!Object.keys(changes).length) return Response.json({ error: "No changes supplied" }, { status: 400 });
  if ("name" in changes && !changes.name) return Response.json({ error: "List name is required" }, { status: 400 });
  const { data, error } = await supabaseAdmin
    .from("lists")
    .update(changes)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ list: data });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  await supabaseAdmin.from("list_items").delete().eq("list_id", id);
  const { error } = await supabaseAdmin
    .from("lists")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ deleted: true });
}

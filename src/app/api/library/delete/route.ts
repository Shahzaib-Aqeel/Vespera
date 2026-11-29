import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body = await request.json();
  if (body.confirm !== "DELETE") {
    return Response.json({ error: "Type DELETE to confirm" }, { status: 400 });
  }
  const { error: listItemsError } = await supabaseAdmin
    .from("list_items")
    .delete()
    .in("list_id",
      (await supabaseAdmin.from("lists").select("id").eq("user_id", userId)).data?.map((list) => list.id) ?? [],
    );
  if (listItemsError) return Response.json({ error: listItemsError.message }, { status: 400 });
  const { error: entryError } = await supabaseAdmin.from("entries").delete().eq("user_id", userId);
  if (entryError) return Response.json({ error: entryError.message }, { status: 400 });
  const { error: listError } = await supabaseAdmin.from("lists").delete().eq("user_id", userId);
  if (listError) return Response.json({ error: listError.message }, { status: 400 });
  await supabaseAdmin.from("goals").delete().eq("user_id", userId);
  await supabaseAdmin.from("settings").delete().eq("user_id", userId);
  return Response.json({ deleted: true });
}

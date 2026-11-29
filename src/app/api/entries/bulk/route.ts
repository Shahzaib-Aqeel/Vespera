import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";
import { parseMediaStatus } from "@/lib/status";

export async function POST(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body: unknown = await request.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Bulk updates must be a JSON object" }, { status: 400 });
  }
  const values = body as Record<string, unknown>;
  const status = parseMediaStatus(values.status);
  const entryIds = values.entryIds;
  const reason = typeof values.reason === "string" ? values.reason.trim() : null;
  if (!status) return Response.json({ error: "Choose a valid title status." }, { status: 400 });
  if (!Array.isArray(entryIds) || entryIds.length < 1 || entryIds.length > 100
    || !entryIds.every((id) => typeof id === "string")
    || new Set(entryIds).size !== entryIds.length) {
    return Response.json({ error: "Select between 1 and 100 unique titles." }, { status: 400 });
  }
  const { data, error } = await supabaseAdmin.rpc("bulk_transition_entry_status", {
    p_user_id: userId,
    p_entry_ids: entryIds,
    p_new_status: status,
    p_reason: reason || null,
  });
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ updated: data });
}

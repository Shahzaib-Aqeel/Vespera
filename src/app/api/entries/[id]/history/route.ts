import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  const { data: entry, error: entryError } = await supabaseAdmin
    .from("entries")
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (entryError) return Response.json({ error: entryError.message }, { status: 500 });
  if (!entry) return Response.json({ error: "Entry not found" }, { status: 404 });

  const [historyResult, sessionsResult] = await Promise.all([
    supabaseAdmin
      .from("status_history")
      .select("id, previous_status, new_status, reason, changed_at")
      .eq("entry_id", id)
      .order("changed_at", { ascending: false }),
    supabaseAdmin
      .from("watch_sessions")
      .select("id, session_type, started_at, completed_at, watched_on, watched_date_precision, notes")
      .eq("entry_id", id)
      .eq("user_id", userId)
      .order("started_at", { ascending: false }),
  ]);
  if (historyResult.error) return Response.json({ error: historyResult.error.message }, { status: 500 });
  if (sessionsResult.error) return Response.json({ error: sessionsResult.error.message }, { status: 500 });
  return Response.json({ statusHistory: historyResult.data, sessions: sessionsResult.data });
}

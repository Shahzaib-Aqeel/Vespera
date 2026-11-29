import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

const widgetIds = new Set([
  "overview",
  "continue",
  "queue",
  "tonight",
  "recent-additions",
  "recently-watched",
  "favorites",
  "close-to-heart",
  "journal",
  "recent-quotes",
  "upcoming-releases",
  "goals",
]);

export async function GET(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ preferences: null }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { data, error } = await supabaseAdmin
    .from("settings")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const saved = data?.data?.dashboard;
  return Response.json({ preferences: saved ?? null });
}

export async function PUT(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body: unknown = await request.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Dashboard preferences must be a JSON object" }, { status: 400 });
  }
  const values = body as Record<string, unknown>;
  const order = values.order;
  const visible = values.visible;
  const isValidList = (value: unknown) =>
    Array.isArray(value)
    && value.length === widgetIds.size
    && value.every((id) => typeof id === "string" && widgetIds.has(id))
    && new Set(value).size === widgetIds.size;
  if (!isValidList(order) || !Array.isArray(visible)
    || !visible.every((id) => typeof id === "string" && widgetIds.has(id))) {
    return Response.json({ error: "Choose valid dashboard widgets and ordering." }, { status: 400 });
  }

  const { data: current, error: readError } = await supabaseAdmin
    .from("settings")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (readError) return Response.json({ error: readError.message }, { status: 500 });
  const existingData = current?.data && typeof current.data === "object" && !Array.isArray(current.data)
    ? current.data as Record<string, unknown>
    : {};
  const data = { ...existingData, dashboard: { order, visible: [...new Set(visible)] } };
  const result = current
    ? await supabaseAdmin.from("settings").update({ data }).eq("user_id", userId)
    : await supabaseAdmin.from("settings").insert({ user_id: userId, data });
  if (result.error) return Response.json({ error: result.error.message }, { status: 400 });
  return Response.json({ preferences: data.dashboard });
}

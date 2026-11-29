import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ configured: false, settings: null });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const { data, error } = await supabaseAdmin
    .from("settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ settings: data });
}

export async function PUT(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body = await request.json();
  const { data: current, error: currentError } = await supabaseAdmin
    .from("settings")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();
  if (currentError) return Response.json({ error: currentError.message }, { status: 500 });
  const previousData = current?.data && typeof current.data === "object" && !Array.isArray(current.data)
    ? current.data as Record<string, unknown>
    : {};
  const incomingData = body.data && typeof body.data === "object" && !Array.isArray(body.data)
    ? body.data as Record<string, unknown>
    : {};
  const payload = {
    user_id: userId,
    theme: body.theme ?? "dark",
    accent: body.accent ?? "#ffb454",
    rating_system: body.ratingSystem ?? "10",
    reduce_transparency: Boolean(body.reduceTransparency),
    default_status: body.defaultStatus ?? "watchlist",
    data: { ...previousData, ...incomingData },
  };
  const { data, error } = await supabaseAdmin
    .from("settings")
    .upsert(payload, { onConflict: "user_id" })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ settings: data });
}

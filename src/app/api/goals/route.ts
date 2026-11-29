import { NextRequest } from "next/server";
import { getRequestUserId, supabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ goals: [] });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const year = request.nextUrl.searchParams.get("year");
  let query = supabaseAdmin.from("goals").select("*").eq("user_id", userId);
  if (year) query = query.eq("year", Number(year));
  const { data, error } = await query.order("year", { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ goals: data });
}

export async function POST(request: NextRequest) {
  if (!supabaseAdmin) return Response.json({ error: "Supabase is not configured" }, { status: 503 });
  const userId = await getRequestUserId(request);
  if (!userId) return Response.json({ error: "Authentication required" }, { status: 401 });
  const body = await request.json();
  const year = Number(body.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return Response.json({ error: "Valid year is required" }, { status: 400 });
  }
  const { data, error } = await supabaseAdmin
    .from("goals")
    .upsert({
      user_id: userId,
      year,
      target_titles: Number(body.targetTitles) || 50,
      target_hours: Number(body.targetHours) || 120,
      progress: body.progress ?? {},
    }, { onConflict: "user_id,year" })
    .select()
    .single();
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ goal: data }, { status: 201 });
}

import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.SUPABASE_ANON_KEY;

export const supabase =
  url && key ? createClient(url, key) : null;

export const supabaseAdmin =
  url && process.env.SUPABASE_SECRET_KEY
    ? createClient(url, process.env.SUPABASE_SECRET_KEY)
    : null;

export async function getRequestUserId(request: NextRequest) {
  if (!supabaseAdmin) return null;
  const authorization = request.headers.get("authorization");
  const token = authorization?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error) return null;
  return data.user?.id ?? null;
}

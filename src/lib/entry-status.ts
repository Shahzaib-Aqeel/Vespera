import { supabaseAdmin } from "@/lib/supabase";
import type { MediaStatus } from "@/lib/status";

export async function transitionEntryStatus({
  userId,
  entryId,
  status,
  reason,
  watchedOn,
  watchedDatePrecision,
}: {
  userId: string;
  entryId: string;
  status: MediaStatus;
  reason?: string;
  watchedOn?: string | null;
  watchedDatePrecision?: "exact" | "month" | "year" | "unknown";
}) {
  if (!supabaseAdmin) throw new Error("Supabase is not configured");
  const { data, error } = await supabaseAdmin.rpc("transition_entry_status", {
    p_user_id: userId,
    p_entry_id: entryId,
    p_new_status: status === "watched" ? "completed" : status,
    p_reason: reason?.trim() || null,
    p_watched_on: watchedOn || null,
    p_watched_date_precision: watchedDatePrecision ?? "exact",
  });
  if (error) throw new Error(error.message);
  return data;
}

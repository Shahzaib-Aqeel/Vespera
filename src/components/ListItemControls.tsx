"use client";

import { createBrowserSupabase } from "@/lib/supabase-browser";
import { Trash2 } from "lucide-react";

export default function ListItemControls({ listId, titleId }: { listId: string; titleId: string }) {
  const remove = async () => {
    if (!window.confirm("Remove this title from the list?")) return;
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    await fetch(`/api/lists/${listId}/items?titleId=${encodeURIComponent(titleId)}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    window.location.reload();
  };
  return <button className="list-remove" onClick={remove} aria-label="Remove title from list"><Trash2 size={15}/></button>;
}

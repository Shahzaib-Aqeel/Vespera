"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { Plus } from "lucide-react";
import Link from "next/link";

type ListRow = {
  id: string;
  name: string;
  description: string | null;
  list_items: unknown[];
};

export default function ListsPage() {
  const [lists, setLists] = useState<ListRow[]>([]);
  const [creating, setCreating] = useState(false);
  const [loadError, setLoadError] = useState("");

  const load = async () => {
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    const response = await fetch("/api/lists", { headers: { Authorization: `Bearer ${token}` } });
    const payload = await response.json();
    setLists(payload.lists ?? []);
  };

  useEffect(() => {
    let active = true;
    const supabase = createBrowserSupabase();
    void supabase.auth.getSession()
      .then(async ({ data }) => {
        const token = data.session?.access_token;
        if (!token) return null;
        const response = await fetch("/api/lists", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error("Could not load your lists");
        return response.json();
      })
      .then((payload) => {
        if (active && payload) setLists(payload.lists ?? []);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(error instanceof Error ? error.message : "Could not load your lists");
      });
    return () => {
      active = false;
    };
  }, []);

  const createList = async () => {
    const name = window.prompt("Name your list");
    if (!name?.trim()) return;
    setCreating(true);
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    await fetch("/api/lists", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ name }),
    });
    setCreating(false);
    await load();
  };

  return (
    <AppShell title="My lists" eyebrow="COLLECTIONS" actions={<button className="secondary-button" onClick={createList} disabled={creating}><Plus size={16}/> New list</button>}>
      {lists.length ? (
        <div className="list-grid">
          {lists.map((list) => (
            <Link className="collection-card glass-panel" href={`/lists/${list.id}`} key={list.id}>
              <div className="collection-collage"><div className="collection-empty">V</div></div>
              <div><h2>{list.name}</h2><p>{list.list_items.length} titles</p></div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state glass-panel"><h2>{loadError || "No custom lists yet"}</h2><p>{loadError ? "Refresh and try again." : "Create a list for date nights, marathons, moods, or friends."}</p></div>
      )}
    </AppShell>
  );
}

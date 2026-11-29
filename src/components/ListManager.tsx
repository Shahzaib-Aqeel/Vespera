"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { Pencil, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ListManager({
  list,
}: {
  list: { id: string; name: string; description: string | null; private: boolean };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(list.name);
  const [description, setDescription] = useState(list.description ?? "");
  const [privateList, setPrivateList] = useState(list.private);

  const save = async () => {
    setSaving(true);
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    await fetch(`/api/lists/${list.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ name, description, private: privateList }),
    });
    setSaving(false);
    setOpen(false);
    window.location.reload();
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${list.name}" and remove all of its items?`)) return;
    const supabase = createBrowserSupabase();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    await fetch(`/api/lists/${list.id}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    router.replace("/lists");
  };

  return (
    <>
      <button className="secondary-button" onClick={() => setOpen(true)}><Pencil size={15}/> Manage</button>
      {open && (
        <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
          <section className="add-modal glass-panel" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div><p className="eyebrow">CUSTOM LIST</p><h2>Edit list</h2></div>
              <button className="icon-button" onClick={() => setOpen(false)} aria-label="Close"><X size={18}/></button>
            </div>
            <div className="form-grid">
              <label className="span-2">Name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
              <label className="span-2">Description<textarea value={description} rows={3} onChange={(event) => setDescription(event.target.value)} /></label>
              <label className="span-2">Visibility<select value={privateList ? "private" : "public"} onChange={(event) => setPrivateList(event.target.value === "private")}><option value="private">Private</option><option value="public">Public</option></select></label>
            </div>
            <div className="manual-actions">
              <button className="danger-button" onClick={remove}><Trash2 size={15}/> Delete list</button>
              <button className="continue-button" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

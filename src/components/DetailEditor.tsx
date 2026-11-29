"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import type { ReelTitle } from "@/lib/types";
import { Pencil, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import WatchedDateFields from "@/components/WatchedDateFields";
import { MEDIA_STATUSES, STATUS_LABELS } from "@/lib/status";

export default function DetailEditor({ title, buttonLabel = "Edit" }: { title: ReelTitle; buttonLabel?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to save title details.");
      const response = await fetch(`/api/titles/${title.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: form.get("title"),
          originalTitle: form.get("originalTitle"),
          type: form.get("type"),
          releaseDate: form.get("releaseDate"),
          runtimeMinutes: form.get("runtimeMinutes"),
          posterUrl: form.get("posterUrl"),
          synopsis: form.get("synopsis"),
          genres: String(form.get("genres") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          originCountries: String(form.get("countries") ?? "").split(",").map((value) => value.trim()).filter(Boolean),
          status: form.get("status"),
          statusReason: form.get("statusReason"),
          startedAt: form.get("startedAt"),
          finishedAt: form.get("finishedAt") || null,
          watchedDatePrecision: form.get("watchedDatePrecision"),
          rating: form.get("rating"),
          priority: form.get("priority"),
          recommendedBy: form.get("recommendedBy"),
          favoriteThoughts: form.get("favoriteThoughts"),
          notes: form.get("notes"),
          watchedWhere: form.get("watchedWhere"),
          watchedFormat: form.get("watchedFormat"),
          watchedLanguage: form.get("watchedLanguage"),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not save title details.");
      setOpen(false);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save title details.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Remove "${title.title}" from your library?`)) return;
    setError("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to remove this title.");
      const response = await fetch(`/api/titles/${title.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not remove title.");
      router.replace("/watchlist");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove title.");
    }
  };

  return (
    <>
      <button className="secondary-button" onClick={() => { setError(""); setOpen(true); }}><Pencil size={16}/> {buttonLabel}</button>
      {open && (
        <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
          <section className="add-modal glass-panel" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div><p className="eyebrow">DETAILS</p><h2>Edit title</h2></div>
              <button className="icon-button" onClick={() => setOpen(false)} aria-label="Close"><X size={18}/></button>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <form className="manual-form" onSubmit={save}>
              <div className="form-grid">
                <label className="span-2">Title<input name="title" defaultValue={title.title} required /></label>
                <label>Original title<input name="originalTitle" defaultValue={title.originalTitle ?? ""} /></label>
                <label>Type<select name="type" defaultValue={title.type}><option value="movie">Movie</option><option value="series">Series</option><option value="miniseries">Miniseries</option><option value="anime">Anime</option><option value="documentary">Documentary</option><option value="short">Short</option><option value="special">Special</option><option value="other">Other</option></select></label>
                <label>Status<select name="status" defaultValue={title.status}>{MEDIA_STATUSES.map((status) => <option value={status} key={status}>{STATUS_LABELS[status]}</option>)}</select></label>
                <label className="span-2">Status note (optional)<textarea name="statusReason" rows={2} defaultValue={title.statusReason ?? ""} placeholder="Why it is paused, dropped, or changed" /></label>
                <label>Priority<select name="priority" defaultValue={title.priority ?? "medium"}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="must">Must watch</option></select></label>
                <label>Rating<input name="rating" type="number" min="0" max="10" step="0.1" defaultValue={title.rating || ""} /></label>
                <WatchedDateFields
                  className="span-2"
                  value={title.watchedDate}
                  initialPrecision={title.watchedDatePrecision ?? (title.watchedDate ? "exact" : "unknown")}
                />
                <label>Started watching<input name="startedAt" type="date" defaultValue={title.startedAt?.slice(0, 10) ?? ""} /></label>
                <label>Runtime<input name="runtimeMinutes" type="number" min="1" defaultValue={title.runtime ?? ""} /></label>
                <label>Release date<input name="releaseDate" type="date" defaultValue={title.releaseDate?.slice(0, 10) ?? ""} /></label>
                <label>Poster URL<input name="posterUrl" type="url" defaultValue={title.poster.startsWith("http") ? title.poster : ""} /></label>
                <label>Countries<input name="countries" defaultValue={title.countries?.join(", ") ?? ""} /></label>
                <label>Genres<input name="genres" defaultValue={title.genres.join(", ")} /></label>
                <label>Recommended by<input name="recommendedBy" defaultValue={title.recommendedBy ?? ""} /></label>
                <label>Where watched<input name="watchedWhere" defaultValue={title.watchedWhere ?? ""} /></label>
                <label>Watch format<input name="watchedFormat" defaultValue={title.watchedFormat ?? ""} placeholder="Subbed, 4K..." /></label>
                <label>Language watched in<input name="watchedLanguage" defaultValue={title.watchedLanguage ?? ""} placeholder="English, Japanese..." /></label>
                <label className="span-2">Synopsis<textarea name="synopsis" rows={3} defaultValue={title.synopsis} /></label>
                <label className="span-2">Favorite thoughts<textarea name="favoriteThoughts" rows={2} defaultValue={title.favoriteThoughts ?? ""} /></label>
                <label className="span-2">Notes<textarea name="notes" rows={3} defaultValue={title.notes ?? ""} /></label>
              </div>
              <div className="manual-actions">
                <button type="button" className="danger-button" onClick={remove}><Trash2 size={15}/> Delete</button>
                <button type="submit" className="continue-button" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

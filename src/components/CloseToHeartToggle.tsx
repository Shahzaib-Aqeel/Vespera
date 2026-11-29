"use client";

import { Heart, X } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase-browser";

export default function CloseToHeartToggle({
  entryId,
  closeToHeart = false,
  reason: initialReason = "",
}: {
  entryId?: string;
  closeToHeart?: boolean;
  reason?: string;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(closeToHeart);
  const [reason, setReason] = useState(initialReason);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (nextEnabled: boolean) => {
    if (!entryId) {
      setError("This title does not have a saved library entry.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to update this collection.");
      const response = await fetch(`/api/entries/${entryId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          closeToHeart: nextEnabled,
          ...(nextEnabled ? { closeToHeartReason: reason.trim() } : {}),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not update Close to My Heart.");
      setEnabled(nextEnabled);
      setEditing(false);
      router.refresh();
    } catch (reasonValue) {
      setError(reasonValue instanceof Error ? reasonValue.message : "Could not update Close to My Heart.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="close-heart-control">
      {enabled ? (
        <button type="button" className="secondary-button close-heart-active" disabled={saving} onClick={() => void save(false)}>
          <Heart size={16} fill="currentColor" /> Close to My Heart
        </button>
      ) : (
        <button type="button" className="secondary-button" disabled={saving} onClick={() => setEditing(true)}>
          <Heart size={16} /> Close to My Heart
        </button>
      )}
      {enabled && reason && <p className="close-heart-reason">{reason}</p>}
      {editing && (
        <div className="close-heart-editor">
          <label>
            Why is it meaningful to you? <span>(optional, private)</span>
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} />
          </label>
          <div className="close-heart-actions">
            <button type="button" className="continue-button" disabled={saving} onClick={() => void save(true)}>
              {saving ? "Saving..." : "Add to collection"}
            </button>
            <button type="button" className="icon-button" onClick={() => setEditing(false)} aria-label="Cancel"><X size={16} /></button>
          </div>
        </div>
      )}
      {error && <span className="detail-action-error" role="alert">{error}</span>}
    </div>
  );
}

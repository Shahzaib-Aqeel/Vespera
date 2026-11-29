"use client";

import { useState, type ReactNode } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";

export type DashboardWidget = {
  id: string;
  label: string;
  content: ReactNode;
};

const defaultVisible = [
  "overview",
  "continue",
  "queue",
  "tonight",
  "recently-watched",
  "favorites",
  "close-to-heart",
  "journal",
  "recent-quotes",
];

function normalizeOrder(order: string[] | undefined, widgetIds: string[]) {
  const savedIds = new Set((order ?? []).filter((id) => widgetIds.includes(id)));
  return [
    ...(order ?? []).filter((id, index) => widgetIds.includes(id) && order?.indexOf(id) === index),
    ...widgetIds.filter((id) => !savedIds.has(id)),
  ];
}

function normalizeVisible(visible: string[] | undefined, widgetIds: string[]) {
  return [...new Set((visible ?? defaultVisible).filter((id) => widgetIds.includes(id)))];
}

export default function DashboardLayout({
  widgets,
  preferences,
}: {
  widgets: DashboardWidget[];
  preferences: { order: string[]; visible: string[] } | null;
}) {
  const widgetIds = widgets.map((widget) => widget.id);
  const [customizing, setCustomizing] = useState(false);
  const [order, setOrder] = useState(() => normalizeOrder(preferences?.order, widgetIds));
  const [visible, setVisible] = useState(() => normalizeVisible(preferences?.visible, widgetIds));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const widgetById = new Map(widgets.map((widget) => [widget.id, widget]));

  const persist = async (nextOrder: string[], nextVisible: string[]) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to save dashboard settings.");
      const response = await fetch("/api/dashboard", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ order: nextOrder, visible: nextVisible }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not save dashboard settings.");
      const saved = payload.preferences as { order?: unknown; visible?: unknown } | undefined;
      if (saved) {
        setOrder(normalizeOrder(Array.isArray(saved.order) ? saved.order : nextOrder, widgetIds));
        setVisible(normalizeVisible(Array.isArray(saved.visible) ? saved.visible : nextVisible, widgetIds));
      }
      setNotice("Dashboard layout saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save dashboard settings.");
    } finally {
      setSaving(false);
    }
  };

  const move = (id: string, direction: -1 | 1) => {
    if (saving) return;
    const index = order.indexOf(id);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= order.length) return;
    const next = [...order];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    setOrder(next);
    void persist(next, visible);
  };

  const toggleVisible = (id: string) => {
    if (saving) return;
    const next = visible.includes(id)
      ? visible.filter((value) => value !== id)
      : [...visible, id];
    setVisible(next);
    void persist(order, next);
  };

  return (
    <>
      <div className="dashboard-customize-row">
        <button type="button" className="secondary-button" aria-expanded={customizing} onClick={() => setCustomizing((current) => !current)}>
          {customizing ? "Close dashboard settings" : "Customize dashboard"}
        </button>
        <span role="status">{saving ? "Saving dashboard…" : notice}</span>
      </div>
      {customizing && (
        <section className="dashboard-customizer glass-panel" aria-label="Dashboard widget settings">
          <p className="eyebrow">SHOW, HIDE, OR REORDER WIDGETS · SAVES AUTOMATICALLY</p>
          {order.map((id, index) => {
            const widget = widgetById.get(id);
            if (!widget) return null;
            return (
              <div className="dashboard-widget-setting" key={id}>
                <label><input type="checkbox" checked={visible.includes(id)} disabled={saving} onChange={() => toggleVisible(id)} />{widget.label}</label>
                <div>
                  <button type="button" className="text-button" disabled={saving || index === 0} onClick={() => move(id, -1)} aria-label={`Move ${widget.label} up`}>↑</button>
                  <button type="button" className="text-button" disabled={saving || index === order.length - 1} onClick={() => move(id, 1)} aria-label={`Move ${widget.label} down`}>↓</button>
                </div>
              </div>
            );
          })}
          {error && <p className="form-error" role="alert">{error}</p>}
          {error && <button type="button" className="continue-button" disabled={saving} onClick={() => void persist(order, visible)}>Retry save</button>}
        </section>
      )}
      <div className="dashboard-widgets">
        {order.filter((id) => visible.includes(id)).map((id) => {
          const widget = widgetById.get(id);
          return widget ? <section className={`dashboard-widget dashboard-widget-${id}`} key={id} aria-label={widget.label}>{widget.content}</section> : null;
        })}
      </div>
    </>
  );
}

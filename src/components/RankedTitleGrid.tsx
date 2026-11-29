"use client";

import { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import TitleCard from "./TitleCard";
import type { ReelTitle } from "@/lib/types";
import { createBrowserSupabase } from "@/lib/supabase-browser";

function SortableCard({
  title,
  rankField,
  disabled,
  selected,
  onToggleSelect,
}: {
  title: ReelTitle;
  rankField: "heartRank" | "queueRank";
  disabled: boolean;
  selected: boolean;
  onToggleSelect?: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: title.id, disabled });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="sortable-card"
    >
      <button className="drag-handle" {...attributes} {...listeners} aria-label={`Reorder ${title.title}`}>
        <GripVertical size={15}/>
      </button>
      <TitleCard title={title} selected={selected} onSelect={onToggleSelect} />
      {typeof title[rankField] === "number" && <span className="rank-position">#{title[rankField]}</span>}
    </div>
  );
}

export default function RankedTitleGrid({
  titles,
  rankField,
  selectedIds,
  onToggleSelect,
}: {
  titles: ReelTitle[];
  rankField: "heartRank" | "queueRank";
  selectedIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
}) {
  const [items, setItems] = useState(titles);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const persist = async (ordered: ReelTitle[]) => {
    setSaving(true);
    setError("");
    try {
      const supabase = createBrowserSupabase();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again to save this ranking.");
      const responses = await Promise.all(ordered.map((title, index) =>
        title.entryId
          ? fetch(`/api/entries/${title.entryId}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(rankField === "heartRank"
              ? { heart_rank: index + 1 }
              : { queue_rank: index + 1 }),
          })
          : Promise.resolve(null),
      ));
      const failedEntry = responses.find((response) => response && !response.ok);
      if (failedEntry) {
        const payload = await failedEntry.json();
        throw new Error(payload.error ?? "Could not save the new ranking.");
      }
      const response = await fetch("/api/rankings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: rankField === "heartRank" ? "heart" : "queue",
          ranking: ordered.map((title, index) => ({ titleId: title.id, rank: index + 1 })),
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        const message = String(payload.error ?? "");
        if (message.includes("ranking_history")) {
          setError("Order saved, but ranking history needs the latest Supabase schema and RLS SQL applied.");
          return;
        }
        throw new Error(message || "Could not save ranking history.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the new ranking.");
    } finally {
      setSaving(false);
    }
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const ordered = arrayMove(items, oldIndex, newIndex);
    setItems(ordered);
    void persist(ordered);
  };

  return (
    <>
      {error && <p className="form-error ranking-error" role="alert">{error}</p>}
      {saving && <p className="collection-count" role="status">Saving ranking…</p>}
      <DndContext id={`ranking-${rankField}`} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
          <div className="poster-grid ranked-grid">
            {items.map((title) => (
              <SortableCard
                key={title.id}
                title={title}
                rankField={rankField}
                disabled={saving}
                selected={selectedIds?.has(title.id) ?? false}
                onToggleSelect={onToggleSelect}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </>
  );
}

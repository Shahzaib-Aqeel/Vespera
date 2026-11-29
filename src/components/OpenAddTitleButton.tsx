"use client";

import { Plus } from "lucide-react";

export default function OpenAddTitleButton() {
  return (
    <button
      className="continue-button"
      onClick={() => window.dispatchEvent(new Event("vespera:open-add-title"))}
    >
      <Plus size={17} /> Add title
    </button>
  );
}

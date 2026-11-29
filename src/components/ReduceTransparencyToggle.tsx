"use client";

import { useEffect, useSyncExternalStore } from "react";

const STORAGE_KEY = "vespera-reduce-transparency";
const CHANGE_EVENT = "vespera-transparency-change";

export default function ReduceTransparencyToggle() {
  const enabled = useSyncExternalStore(
    (notify) => {
      window.addEventListener("storage", notify);
      window.addEventListener(CHANGE_EVENT, notify);
      return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(CHANGE_EVENT, notify);
      };
    },
    () => window.localStorage.getItem(STORAGE_KEY) === "true",
    () => false,
  );

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-transparency", enabled);
  }, [enabled]);

  const toggle = (checked: boolean) => {
    window.localStorage.setItem(STORAGE_KEY, String(checked));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return (
    <label className="transparency-toggle">
      <span>Reduce transparency</span>
      <input
        type="checkbox"
        checked={enabled}
        onChange={(event) => toggle(event.target.checked)}
      />
    </label>
  );
}

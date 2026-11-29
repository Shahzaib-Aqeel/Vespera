"use client";

import { useEffect } from "react";

export default function GlassPointerEffects() {
  useEffect(() => {
    let activeSurface: HTMLElement | null = null;
    let pendingPointer: PointerEvent | null = null;
    let animationFrame = 0;
    const selector = [
      ".glass-panel",
      ".title-card-poster",
      ".dock-item",
      ".icon-button",
      ".secondary-button",
      ".add-button",
      ".continue-button",
      ".filter-bar button",
      ".detail-tabs button",
      ".mobile-dock a",
    ].join(",");

    const updatePointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pendingPointer = event;
      if (animationFrame) return;
      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = 0;
        const pointer = pendingPointer;
        pendingPointer = null;
        const target = pointer?.target;
        if (!(target instanceof Element) || !pointer) return;
        const surface = target.closest<HTMLElement>(selector);
        if (activeSurface && activeSurface !== surface) {
          activeSurface.style.removeProperty("--pointer-x");
          activeSurface.style.removeProperty("--pointer-y");
        }
        if (!surface) {
          activeSurface = null;
          return;
        }
        const bounds = surface.getBoundingClientRect();
        surface.style.setProperty("--pointer-x", `${pointer.clientX - bounds.left}px`);
        surface.style.setProperty("--pointer-y", `${pointer.clientY - bounds.top}px`);
        activeSurface = surface;
      });
    };

    const clearPointer = (event: PointerEvent) => {
      const related = event.relatedTarget;
      if (activeSurface && related instanceof Node && activeSurface.contains(related)) return;
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      pendingPointer = null;
      activeSurface?.style.removeProperty("--pointer-x");
      activeSurface?.style.removeProperty("--pointer-y");
      activeSurface = null;
    };

    window.addEventListener("pointermove", updatePointer, { passive: true });
    window.addEventListener("pointerout", clearPointer, { passive: true });
    return () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("pointermove", updatePointer);
      window.removeEventListener("pointerout", clearPointer);
    };
  }, []);

  return null;
}

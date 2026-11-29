"use client";

import { motion } from "framer-motion";
import { useState } from "react";

export default function LiquidTabs({
  id,
  items,
  initial,
  onChange,
}: {
  id: string;
  items: string[];
  initial?: string;
  onChange?: (item: string) => void;
}) {
  const [active, setActive] = useState(initial ?? items[0] ?? "");

  return (
    <div className="glass-tabs" role="tablist" aria-label={id}>
      {items.map((item) => (
        <button
          aria-selected={active === item}
          className={active === item ? "active" : ""}
          key={item}
          onClick={() => {
            setActive(item);
            onChange?.(item);
          }}
          role="tab"
          type="button"
        >
          {active === item && (
            <motion.span
              className="glass-tab-indicator"
              layoutId={`glass-tab-${id}`}
              transition={{ type: "spring", stiffness: 440, damping: 34 }}
            />
          )}
          <span className="glass-tab-label">{item}</span>
        </button>
      ))}
    </div>
  );
}

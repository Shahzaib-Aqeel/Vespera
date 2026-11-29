"use client";

import { useState } from "react";
import type { WatchedDatePrecision } from "@/lib/watched-date";

function initialInputValue(value: string | undefined, precision: WatchedDatePrecision) {
  if (!value || precision === "unknown") return "";
  const date = value.slice(0, 10);
  if (precision === "year") return date.slice(0, 4);
  if (precision === "month") return date.slice(0, 7);
  return date;
}

export default function WatchedDateFields({
  value,
  initialPrecision = "exact",
  className,
}: {
  value?: string;
  initialPrecision?: WatchedDatePrecision;
  className?: string;
}) {
  const [precision, setPrecision] = useState<WatchedDatePrecision>(initialPrecision);
  const [dateValue, setDateValue] = useState(() => initialInputValue(value, initialPrecision));

  const changePrecision = (next: WatchedDatePrecision) => {
    if (precision === "exact" && next === "month") setDateValue(dateValue.slice(0, 7));
    else if (precision === "exact" && next === "year") setDateValue(dateValue.slice(0, 4));
    else if (precision === "month" && next === "year") setDateValue(dateValue.slice(0, 4));
    else if (precision === "month" && next === "exact" && dateValue) setDateValue(`${dateValue}-01`);
    else if (precision === "year" && next === "month" && dateValue) setDateValue(`${dateValue}-01`);
    else if (precision === "year" && next === "exact" && dateValue) setDateValue(`${dateValue}-01-01`);
    else if (next === "unknown") setDateValue("");
    setPrecision(next);
  };

  return (
    <label className={`watched-date-field ${className ?? ""}`.trim()}>
      When did you watch it?
      <select
        name="watchedDatePrecision"
        value={precision}
        onChange={(event) => changePrecision(event.target.value as WatchedDatePrecision)}
      >
        <option value="exact">Exact date</option>
        <option value="month">Month and year</option>
        <option value="year">Year only</option>
        <option value="unknown">I don&apos;t remember</option>
      </select>
      {precision === "unknown" ? (
        <>
          <input type="hidden" name="finishedAt" value="" />
          <small>Saved as an unknown watched date.</small>
        </>
      ) : (
        <input
          name="finishedAt"
          type={precision === "year" ? "number" : precision === "month" ? "month" : "date"}
          min={precision === "year" ? "1900" : undefined}
          step={precision === "year" ? "1" : undefined}
          value={dateValue}
          onChange={(event) => setDateValue(event.target.value)}
          required
        />
      )}
    </label>
  );
}

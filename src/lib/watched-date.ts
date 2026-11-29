export type WatchedDatePrecision = "exact" | "month" | "year" | "unknown";

export function watchedYear(value: string | undefined, precision: WatchedDatePrecision | undefined) {
  if (!value || precision === "unknown") return null;
  return value.slice(0, 4);
}

export function watchedMonth(value: string | undefined, precision: WatchedDatePrecision | undefined) {
  if (!value || precision === "unknown" || precision === "year") return null;
  return value.slice(0, 7);
}

export function watchedDay(value: string | undefined, precision: WatchedDatePrecision | undefined) {
  if (!value || (precision && precision !== "exact")) return null;
  return value.slice(0, 10);
}

export function normalizeWatchedDate(
  value: string | undefined,
  precision: WatchedDatePrecision | undefined,
): { value: string | null; precision: WatchedDatePrecision | null } | null {
  const date = value?.trim() ?? "";
  if (!date) return { value: null, precision: precision === "unknown" ? "unknown" : null };
  if (precision === "unknown") return null;

  if (precision === "month") {
    if (!/^\d{4}-\d{2}$/.test(date)) return null;
    const month = Number(date.slice(5, 7));
    if (month < 1 || month > 12) return null;
    return { value: `${date}-01`, precision };
  }

  if (precision === "year") {
    if (!/^\d{4}$/.test(date)) return null;
    return { value: `${date}-01-01`, precision };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return null;
  return { value: date, precision: "exact" };
}

export function formatWatchedDate(
  value: string | undefined,
  precision: WatchedDatePrecision | undefined,
): string {
  if (!value || precision === "unknown") return "Date unknown";
  if (precision === "year") return value.slice(0, 4);
  if (precision === "month") {
    const [year, month] = value.slice(0, 7).split("-").map(Number);
    if (!year || !month) return "Date unknown";
    return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime())
    ? "Date unknown"
    : parsed.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

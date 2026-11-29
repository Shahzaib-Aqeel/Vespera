export function getAvailableRecapYear(date = new Date()): string | null {
  return date.getMonth() === 0 ? String(date.getFullYear() - 1) : null;
}

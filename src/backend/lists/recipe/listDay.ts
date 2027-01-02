// RF-LP-16, ADR-0067 §1: a day as a list writes it: «1/9/2026», «01-09-26», «2026-09-01», or a spreadsheet's day number; null:
// it is not a whole date.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";

const isoDay = (year: number, month: number, day: number): string | null => {
  const date = new Date(Date.UTC(year < 100 ? 2000 + year : year, month - 1, day));
  const isReal = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isReal ? date.toISOString().slice(0, 10) : null;
};

// From 1982 to 2119: outside, a number is something else.
const dayNumber = (cell: number): string | null =>
  cell > 30_000 && cell < 80_000
    ? new Date(Math.floor(cell - 25_569) * 86_400_000).toISOString().slice(0, 10)
    : null;

export const listDay = (cell: SheetCell): string | null => {
  if (typeof cell === "number") return dayNumber(cell);
  const text = cellText(cell);
  const parts = /^(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4})$/.exec(text);
  if (!parts) return null;
  const [one, month, other] = parts.slice(1).map(Number) as [number, number, number];
  return /^\d{4}/.test(text) ? isoDay(one, month, other) : isoDay(other, month, one);
};

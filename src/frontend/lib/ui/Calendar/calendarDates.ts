// CU-10 CU-12 CU-13 CU-15: the days the calendar works with are ISO strings («2026-12-14»), so they
// compare as text and travel to the backend as they are. The plain date functions live in shared/dates
// (the one part of shared that lib may import); the calendar grid's ones stay here.
import { dateOf } from "@shared/dates/dateOf";
import { isoOf } from "@shared/dates/isoOf";

export const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export interface Month {
  year: number;
  // 0–11.
  month: number;
}

export const monthOf = (iso: string): Month => {
  const date = dateOf(iso);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
};

export const addMonths = ({ year, month }: Month, months: number): Month => {
  const index = year * 12 + month + months;
  return { year: Math.floor(index / 12), month: index % 12 };
};

// The days of a month, and how many blanks go before the 1st in a week that starts on Monday.
export const monthDays = ({ year, month }: Month): { lead: number; days: string[] } => {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const days = Array.from({ length: count }, (_, index) => isoOf(year, month, index + 1));
  return { lead: (first + 6) % 7, days };
};

// Within the first and last days that can be chosen (either may be missing).
export const isInRange = (
  day: string,
  range: { min?: string | undefined; max?: string | undefined },
): boolean => (!range.min || day >= range.min) && (!range.max || day <= range.max);

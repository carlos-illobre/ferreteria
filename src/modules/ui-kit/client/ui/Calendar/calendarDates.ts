// CU-10 CU-12 CU-13 CU-15: the days the calendar works with are ISO strings («2026-12-14»), so they
// compare as text and travel to the backend as they are. The plain date functions live in the es-ar
// module (@modules/es-ar/shared); the calendar grid's ones stay here.
import { isoOf } from "@modules/es-ar/shared/isoOf";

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

// The month of a day («2026-12-14») or of a month («2026-12»).
export const monthOf = (iso: string): Month => ({
  year: Number(iso.slice(0, 4)),
  month: Number(iso.slice(5, 7)) - 1,
});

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

export interface DateRange {
  min?: string | undefined;
  max?: string | undefined;
}

// Within the first and last days that can be chosen (either may be missing). A month or a year («2026-12», «2026») is when
// some of its days are.
export const isInRange = (cell: string, { min, max }: DateRange): boolean =>
  (!min || cell >= min.slice(0, cell.length)) && (!max || cell <= max.slice(0, cell.length));

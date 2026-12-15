// CU-10 CU-12 CU-13 CU-15: the days the calendar works with are ISO strings («2026-12-14»), so they
// compare as text and travel to the backend as they are.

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

const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export interface Month {
  year: number;
  // 0–11.
  month: number;
}

const two = (value: number): string => String(value).padStart(2, "0");

export const isoOf = (year: number, month: number, day: number): string =>
  `${year}-${two(month + 1)}-${two(day)}`;

// Noon in UTC: no time zone moves it to another day.
const dateOf = (iso: string): Date => new Date(`${iso}T12:00:00Z`);

export const monthOf = (iso: string): Month => {
  const date = dateOf(iso);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
};

export const addDays = (iso: string, days: number): string => {
  const date = dateOf(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return isoOf(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};

export const addMonths = ({ year, month }: Month, months: number): Month => {
  const index = year * 12 + month + months;
  return { year: Math.floor(index / 12), month: index % 12 };
};

// «14/12», as lists and notices say a day of this year.
export const dayMonth = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

// «Lun 14/12/2026», as the field under a date says it (docs/ux/maqueta/fb.js FB.dateText).
export const dateText = (iso: string): string =>
  `${WEEKDAYS[dateOf(iso).getUTCDay()]} ${dayMonth(iso)}/${iso.slice(0, 4)}`;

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

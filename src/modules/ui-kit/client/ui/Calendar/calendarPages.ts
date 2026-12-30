// docs/ux/lineamientos.md «Fechas», RF-GE-16: what the calendar shows at once: the days of a month, the months of a year, or 24 years,
// so a day of many years ago is three choices away.
import {
  addMonths,
  type DateRange,
  isInRange,
  type Month,
  monthDays,
  monthOf,
  MONTHS,
} from "./calendarDates";

export type CalendarView = "days" | "months" | "years";

export interface CalendarPage {
  view: CalendarView;
  month: Month;
  today: string;
}

const YEARS = 24;
// Years after this one on the page that has it; the others are before.
const AHEAD = 4;
const monthsIn: Readonly<Record<CalendarView, number>> = { days: 1, months: 12, years: YEARS * 12 };

const firstYear = ({ month: { year }, today }: CalendarPage): number => {
  const first = Number(today.slice(0, 4)) + AHEAD - YEARS + 1;
  return first + Math.floor((year - first) / YEARS) * YEARS;
};

const isoMonth = (year: number, month: number): string => `${year}-${String(month + 1).padStart(2, "0")}`;

// What can be chosen there: «2026-12-14», «2026-12» or «2026».
export const cellsOf = (page: CalendarPage): string[] => {
  const { view, month } = page;
  if (view === "days") return monthDays(month).days;
  if (view === "months") return MONTHS.map((_, index) => isoMonth(month.year, index));
  return Array.from({ length: YEARS }, (_, index) => String(firstYear(page) + index));
};

export const movedPage = (page: CalendarPage, steps: number): CalendarPage => ({
  ...page,
  month: addMonths(page.month, steps * monthsIn[page.view]),
});

// Pages with nothing to choose are not offered.
export const neighborsOf = (page: CalendarPage, range: DateRange): { hasPrev: boolean; hasNext: boolean } => {
  const isOffered = (steps: number): boolean =>
    cellsOf(movedPage(page, steps)).some((cell) => isInRange(cell, range));
  return { hasPrev: isOffered(-1), hasNext: isOffered(1) };
};

export const titleOf = (page: CalendarPage): string => {
  const { year, month } = page.month;
  if (page.view === "days") return `${MONTHS[month]} ${year}`;
  return page.view === "months" ? String(year) : `${firstYear(page)} – ${firstYear(page) + YEARS - 1}`;
};

// Page keys: a month, or with Shift a year; 0 where there is nothing to choose, null for any other key.
export const stepsOfKey = (
  { key, shiftKey }: Pick<KeyboardEvent, "key" | "shiftKey">,
  page: CalendarPage,
  range: DateRange,
): number | null => {
  const way = new Map([
    ["PageUp", -1],
    ["PageDown", 1],
  ]).get(key);
  if (way === undefined) return null;
  const steps = shiftKey && page.view === "days" ? way * 12 : way;
  return cellsOf(movedPage(page, steps)).some((cell) => isInRange(cell, range)) ? steps : 0;
};

// A month or a year, as it is shown and as it is read aloud.
export const cellTexts = (cell: string): { short: string; full: string } => {
  const name = MONTHS[monthOf(cell).month];
  return name
    ? { short: name.slice(0, 3), full: `${name} ${cell.slice(0, 4)}` }
    : { short: cell, full: cell };
};

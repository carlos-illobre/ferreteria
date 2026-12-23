// CU-16, RF-RE-01, RF-RE-05: the business days of a period, from its first day to today (Argentina's, ADR-0023 §5),
// and the period before it up to the same point: yesterday up to this time, last week up to this weekday and time,
// the month before up to this day of the month, the year before up to this date. A day the month before lacks
// (31/12 → 30/11) is its last one.
import { addDays } from "@modules/es-ar/shared/addDays";
import { dateOf } from "@modules/es-ar/shared/dateOf";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { isoOf } from "@modules/es-ar/shared/isoOf";
import type { ReportPeriod } from "@shared/reports/types";
import type { SalesRange } from "./db/salesOfRange";

export interface ReportRange {
  current: SalesRange;
  before: SalesRange;
}

// The same day some months before or after, or the last day of that month when it is shorter.
export const monthsAfter = (day: string, months: number): string => {
  const date = dateOf(day);
  const at = date.getUTCFullYear() * 12 + date.getUTCMonth() + months;
  const [year, month] = [Math.floor(at / 12), at % 12];
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return isoOf(year, month, Math.min(date.getUTCDate(), last));
};

// Monday first, as the chart's week goes.
export const mondayOf = (day: string): string => addDays(day, -((dateOf(day).getUTCDay() + 6) % 7));

// [the period's first day, the first day of the one before, the same point in the one before]
const bounds: Record<ReportPeriod, (today: string) => [string, string, string]> = {
  day: (today) => [today, addDays(today, -1), addDays(today, -1)],
  week: (today) => [mondayOf(today), addDays(mondayOf(today), -7), addDays(today, -7)],
  month: (today) => {
    const before = monthsAfter(today, -1);
    return [`${today.slice(0, 7)}-01`, `${before.slice(0, 7)}-01`, before];
  },
  year: (today) => {
    const before = monthsAfter(today, -12);
    return [`${today.slice(0, 4)}-01-01`, `${before.slice(0, 4)}-01-01`, before];
  },
};

export const reportRange = (period: ReportPeriod, today: string, now: Date): ReportRange => {
  const [from, beforeFrom, beforeTo] = bounds[period](today);
  // Argentina keeps one offset all year: the same time on another day is whole days before.
  const until = new Date(now.getTime() - daysBetween(beforeTo, today) * 86_400_000);
  return {
    current: { from, to: today, until: now.toISOString() },
    before: { from: beforeFrom, to: beforeTo, until: until.toISOString() },
  };
};

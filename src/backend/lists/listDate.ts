// CU-04: when a sheet came in, as Planillas and Historial say it: «Hoy, 09:12» on the shop's day, «02/12» before
// (ADR-0023 §5); the summary's «hoy» and «ayer» in lower case.
import { businessDay } from "@backend/app/businessDay";
import { dayMonth } from "@shared/dates/dayMonth";
import { daysBetween } from "@shared/dates/daysBetween";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Argentina/Buenos_Aires",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const listDate = (at: string, now: Date): string => {
  const day = businessDay(new Date(at));
  return day === businessDay(now) ? `Hoy, ${clock.format(new Date(at))}` : dayMonth(day);
};

export const summaryDay = (day: string, now: Date): string => {
  const ago = daysBetween(day, businessDay(now));
  if (ago === 0) return "hoy";
  return ago === 1 ? "ayer" : dayMonth(day);
};

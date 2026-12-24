// RF-AU-19 (S4 UI-13): a quick span of Actividad, counted from the server's business day: «Hoy» is today here, whenever
// the page was opened. None, nothing.
import { businessDay } from "@backend/app/businessDay";
import { addDays } from "@modules/es-ar/shared/addDays";
import { activitySpans, type ActivitySpan } from "@shared/audit/activitySpans";
import { dayInstants } from "@shared/audit/dayInstants";

export const spanInstants = (span: ActivitySpan | undefined, now: Date): { from?: string; to?: string } => {
  if (span === undefined) return {};
  const today = businessDay(now);
  return dayInstants(addDays(today, -activitySpans[span]), today);
};

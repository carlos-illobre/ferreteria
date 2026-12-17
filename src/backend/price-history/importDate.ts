// CU-04 RF-LP-07: when an import was, as Historial says it: «Hoy, 09:12» on the shop's day, «02/12» before
// (ADR-0023 §5). The same words as Planillas (lists/listDate.ts); a feature does not import another's files.
import { businessDay } from "@backend/app/businessDay";
import { dayMonth } from "@shared/dates/dayMonth";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Argentina/Buenos_Aires",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const importDate = (at: string, now: Date): string => {
  const day = businessDay(new Date(at));
  return day === businessDay(now) ? `Hoy, ${clock.format(new Date(at))}` : dayMonth(day);
};

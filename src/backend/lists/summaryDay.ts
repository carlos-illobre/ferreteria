// CU-04 step 5: the day of the import summary, in lower case: «hoy», «ayer», «04/12» before (ADR-0023 §5).
import { businessDay } from "@backend/app/businessDay";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";

export const summaryDay = (day: string, now: Date): string => {
  const ago = daysBetween(day, businessDay(now));
  if (ago === 0) return "hoy";
  return ago === 1 ? "ayer" : dayMonth(day);
};

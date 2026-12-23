// CU-04 RF-LP-07: when a sheet came in or was imported, as Planillas and Historial say it: «Hoy, 09:12» on the
// shop's day, «02/12» before (ADR-0023 §5).
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { businessDay } from "./businessDay";
import { shopClock } from "./shopClock";

export const importedWhen = (at: string, now: Date): string => {
  const day = businessDay(new Date(at));
  return day === businessDay(now) ? `Hoy, ${shopClock(new Date(at))}` : dayMonth(day);
};

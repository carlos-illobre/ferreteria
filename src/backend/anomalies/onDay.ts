// CU-03: a day as a sentence says it, on the shop's calendar (ADR-0023 §5): «hoy», «ayer», «el martes» within the week
// and «el 14/12» before («Revisada el martes», «3 pedidos hoy»).
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";

export const onDay = (day: string, today: string): string => {
  const ago = daysBetween(day, today);
  if (ago === 0) return "hoy";
  if (ago === 1) return "ayer";
  return `el ${ago < 7 ? weekdayName(day).toLowerCase() : dayMonth(day)}`;
};

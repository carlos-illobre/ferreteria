// When an entry happened, as the list says it (RF-AU-19), on the shop's calendar and clock (ADR-0023 §5): the time
// («09:58») and the head of its day («Hoy», «Ayer», «Miércoles 9 de diciembre», with the year when it is another).
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import { businessDay } from "@backend/app/businessDay";
import { monthName } from "@backend/app/monthName";
import { shopClock } from "@backend/app/shopClock";

const longDay = (day: string, today: string): string => {
  const year = day.slice(0, 4) === today.slice(0, 4) ? "" : ` de ${day.slice(0, 4)}`;
  return `${weekdayName(day)} ${Number(day.slice(8, 10))} de ${monthName(day.slice(0, 7))}${year}`;
};

export const dayHead = (at: string, now: Date): { when: string; day: string } => {
  const instant = new Date(at);
  const day = businessDay(instant);
  const today = businessDay(now);
  const ago = daysBetween(day, today);
  const head = ago === 0 ? "Hoy" : ago === 1 ? "Ayer" : longDay(day, today);
  return { when: shopClock(instant), day: head };
};

// When something happened, as a screen says it (a report sent, CU-17; a user last seen, RF-US-01): «Hoy, 10:12»,
// «Ayer, 17:25», «Lunes, 11:30» within the week and «14/12, 09:12» before, on the shop's calendar and clock
// (ADR-0023 §5).
import { businessDay } from "./businessDay";
import { dayMonth } from "@shared/dates/dayMonth";
import { daysBetween } from "@shared/dates/daysBetween";
import { weekdayName } from "@shared/dates/weekdayName";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Argentina/Buenos_Aires",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const dayText = (day: string, today: string): string => {
  const ago = daysBetween(day, today);
  if (ago === 0) return "Hoy";
  if (ago === 1) return "Ayer";
  return ago < 7 ? weekdayName(day) : dayMonth(day);
};

export const whenText = (at: Date, now: Date): string =>
  `${dayText(businessDay(at), businessDay(now))}, ${clock.format(at)}`;

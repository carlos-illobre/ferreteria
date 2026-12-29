// Argentina's calendar and clock for the shop's hours (ADR-0023 §5), whatever the zone of the server or the device.
import { dateOf } from "@modules/es-ar/shared/dateOf";

const zone = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

// The instant as Argentina's wall clock reads it, written as if it were UTC.
const wallOf = (instant: number): number => {
  const part = Object.fromEntries(
    zone.formatToParts(instant).map(({ type, value }) => [type, Number(value)]),
  );
  const [year, month, day, hour, minute, second] = ["year", "month", "day", "hour", "minute", "second"].map(
    (type) => Number(part[type]),
  );
  return Date.UTC(Number(year), Number(month) - 1, day, hour, minute, second);
};

// The ISO day of an instant in Argentina.
const dayOf = (instant: Date): string => new Date(wallOf(instant.getTime())).toISOString().slice(0, 10);

// Its time there, «09:12».
const clockOf = (instant: Date): string => new Date(wallOf(instant.getTime())).toISOString().slice(11, 16);

// Monday = 0 … Sunday = 6, as the hours list them.
const weekdayOf = (day: string): number => (dateOf(day).getUTCDay() + 6) % 7;

// The instant of a minute of an ISO day in Argentina.
const instantOf = (day: string, minute: number): Date => {
  const guess = Date.parse(`${day}T00:00:00Z`) + minute * 60_000;
  return new Date(guess - (wallOf(guess) - guess));
};

export const shopTime = { dayOf, clockOf, weekdayOf, instantOf };

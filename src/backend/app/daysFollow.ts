// S4 SRV-15: whether the days the daily tasks ran vouch for the clock, for whatever is deleted by age, which is lost for
// good: "close" (the days before today follow each other, for as long as the thing is kept, clockVouchDays at most), "far" (a
// clock gone ahead, which may stay so for days, or the app off for long) or "first" (no day before: a new database, or a
// restored copy, which comes without them). They delete only when it is "close". Two days follow when less than a week
// is between them (the shop closed), and less for what is kept little: up to half of what it is kept, or the next day.
import type { Kysely } from "kysely";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { securityLimits } from "@shared/security/securityLimits";
import type { Database } from "@backend/db/schema";
import { businessDay } from "./businessDay";

const closeDays = 7;
const { clockVouchDays } = securityLimits;

export const daysFollow = async (
  db: Kysely<Database>,
  now: Date,
  keptDays: number,
): Promise<"close" | "far" | "first"> => {
  const today = businessDay(now);
  const runs = await db
    .selectFrom("daily_run")
    .select("day")
    .where("day", "<", today)
    .orderBy("day", "desc")
    .limit(clockVouchDays)
    .execute();
  if (runs.length === 0) return "first";
  const gap = Math.min(closeDays, Math.max(1, Math.floor(keptDays / 2)));
  const days = [today, ...runs.map(({ day }) => day)];
  const jump = days.findIndex((day, at) => at > 0 && daysBetween(day, days[at - 1] as string) > gap);
  const oldest = days.at(jump === -1 ? -1 : jump - 1) as string;
  return daysBetween(oldest, today) >= Math.min(clockVouchDays, keptDays) ? "close" : "far";
};

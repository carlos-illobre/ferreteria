// S4 SRV-15: whether today follows the last day the daily tasks ran, for the ones that delete by age: "close" (within
// a week), "far" (a clock gone ahead, or the app off for long) or "first" (no day before: a new database, or a
// restored copy, which comes without them). They delete only when it is "close".
import type { Kysely } from "kysely";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import type { Database } from "@backend/db/schema";
import { businessDay } from "./businessDay";

const closeDays = 7;

export const daysFollow = async (db: Kysely<Database>, now: Date): Promise<"close" | "far" | "first"> => {
  const today = businessDay(now);
  const last = await db
    .selectFrom("daily_run")
    .select("day")
    .where("day", "<", today)
    .orderBy("day", "desc")
    .executeTakeFirst();
  if (last === undefined) return "first";
  return daysBetween(last.day, today) > closeDays ? "far" : "close";
};

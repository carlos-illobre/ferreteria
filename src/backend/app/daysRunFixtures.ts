// Tests only (ADR-0046): the days before one on which the daily tasks ran, as on a server that is used every day.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { businessDay } from "./businessDay";

const dayMs = 24 * 60 * 60 * 1000;

export const ranEveryDay = async (
  db: Pick<Kysely<Database>, "insertInto">,
  before: string,
  days = 31,
): Promise<void> => {
  const rows = Array.from({ length: days }, (_, n) => ({
    day: businessDay(new Date(Date.parse(before) - (n + 1) * dayMs)),
    started_at: before,
  }));
  await db
    .insertInto("daily_run")
    .values(rows)
    .onConflict((conflict) => conflict.column("day").doNothing())
    .execute();
};

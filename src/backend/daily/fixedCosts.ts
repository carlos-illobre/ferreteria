// ADR-0037 §2 RF-RE-03: the recurring fixed costs of the business month, created by themselves to be confirmed
// with one tap, each with the amount of its latest month. Those of a month the system was not used are created
// all the same on return (only this month's). The unique key (recurring cost + month) makes it idempotent.
import type { Selectable } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import type { DailyTask } from "./runDailyTasks";

type Cost = Selectable<Database["fixed_cost"]>;

// The latest row of each recurring cost, by the first one (the one the copies point to).
const latestOf = (rows: Cost[]): Map<string, Cost> => {
  const latest = new Map<string, Cost>();
  for (const row of rows) {
    const first = row.recurring_from_id ?? row.id;
    if (!latest.has(first)) latest.set(first, row);
  }
  return latest;
};

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const month = businessDay(now).slice(0, 7);
  const rows = await db
    .selectFrom("fixed_cost")
    .selectAll()
    .where("is_recurring", "=", 1)
    .where("month", "<", month)
    .orderBy("month", "desc")
    .orderBy("created_at", "desc")
    .execute();
  const latest = [...latestOf(rows)];
  if (!latest.length) return;
  await db
    .insertInto("fixed_cost")
    .values(
      latest.map(([first, { category, name, amount_cents }]) => ({
        ...{ id: newId(now), category, name, amount_cents, paid_day: null, month, is_recurring: 1 as const },
        ...{ recurring_from_id: first, receipt_name: null, created_at: now.toISOString() },
      })),
    )
    .onConflict((conflict) => conflict.columns(["recurring_from_id", "month"]).doNothing())
    .execute();
};

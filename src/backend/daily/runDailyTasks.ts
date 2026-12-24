// ADR-0037: the daily tasks run with the first request of each business day (Argentina), after it is
// answered; no timer. The conditional insert in daily_run picks who runs them, so with two instances they still
// run once. If one fails it is logged, goes to Anomalías (RF-AN-05) and the day is released, so the next request runs them again (they are
// idempotent).
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import type { StartContext } from "@backend/app/featureModules";
import { recordFailure } from "@backend/app/recordFailure";

// Like a start task, it gets the database, the clock and the folder of the stored files.
export type DailyTask = (run: StartContext) => Promise<void>;
export type DailyTasks = Record<string, { dailyTask: DailyTask }>;

interface DayRun extends StartContext {
  day: string;
}

const runDay = async ({ db, clock, filesDir, day }: DayRun, tasks: DailyTasks): Promise<void> => {
  const { numInsertedOrUpdatedRows } = await db
    .insertInto("daily_run")
    .values({ day, started_at: clock().toISOString() })
    .onConflict((conflict) => conflict.column("day").doNothing())
    .executeTakeFirstOrThrow();
  if (numInsertedOrUpdatedRows === 0n) return;
  // "./lateOrders.ts" → "lateOrders".
  for (const [path, { dailyTask }] of Object.entries(tasks))
    await dailyTask({ db, clock, filesDir }).catch(async (error: unknown) => {
      await recordFailure(
        { db, clock },
        { where: `tarea del día: ${path.replace(/^\.\/|\.ts$/g, "")}`, error },
      );
      throw error;
    });
};

export const runDailyTasks = (tasks: DailyTasks): MiddlewareHandler<AppEnv> => {
  // The day this instance already handled: its other requests skip the database.
  let handledDay = "";
  return async (c, next) => {
    await next();
    const run = {
      db: c.var.db,
      clock: c.var.clock,
      filesDir: c.var.filesDir,
      day: businessDay(c.var.clock()),
    };
    if (run.day === handledDay) return;
    handledDay = run.day;
    void runDay(run, tasks)
      .catch(async (error: unknown) => {
        console.error(`Daily tasks of ${run.day} failed:`, error);
        handledDay = "";
        await run.db.deleteFrom("daily_run").where("day", "=", run.day).execute();
      })
      // With the database broken the day cannot be released either: nobody waits for this, so it must not take the
      // server down.
      .catch((error: unknown) => console.error(error));
  };
};

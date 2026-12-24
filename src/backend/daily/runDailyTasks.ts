// ADR-0037: the daily tasks run with the first request of each business day (Argentina), after it is
// answered; no timer. The conditional insert in daily_run picks who runs them, so with two instances they still
// run once. One that fails is logged, goes to Anomalías (RF-AN-05), does not hold the others back and runs again with
// the next request (they are idempotent), also when the database could not even release the day (S5 SRV-6).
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

const isTaken = async ({ db, clock, day }: DayRun): Promise<boolean> => {
  const { numInsertedOrUpdatedRows } = await db
    .insertInto("daily_run")
    .values({ day, started_at: clock().toISOString() })
    .onConflict((conflict) => conflict.column("day").doNothing())
    .executeTakeFirstOrThrow();
  return numInsertedOrUpdatedRows === 0n;
};

// The ones that failed.
const runAll = async ({ db, clock, filesDir }: DayRun, tasks: DailyTasks): Promise<DailyTasks> => {
  const failed: DailyTasks = {};
  for (const [path, task] of Object.entries(tasks))
    await task.dailyTask({ db, clock, filesDir }).catch(async (error: unknown) => {
      failed[path] = task;
      // "./lateOrders.ts" → "lateOrders".
      const where = `tarea del día: ${path.replace(/^\.\/|\.ts$/g, "")}`;
      console.error(`Failed, ${where}:`, error);
      await recordFailure({ db, clock }, { where, error });
    });
  return failed;
};

export const runDailyTasks = (tasks: DailyTasks): MiddlewareHandler<AppEnv> => {
  // The day this instance already handled: its other requests skip the database.
  let handledDay = "";
  // The ones of a day that failed here, run again without asking who takes the day.
  let left: { day: string; tasks: DailyTasks } | null = null;

  // None when another instance took the day.
  const tasksFor = async (run: DayRun): Promise<DailyTasks> => {
    const taken = await isTaken(run);
    if (left?.day === run.day) return left.tasks;
    return taken ? {} : tasks;
  };

  const runDay = async (run: DayRun): Promise<void> => {
    const failed = await runAll(run, await tasksFor(run));
    if (Object.keys(failed).length === 0) return;
    left = { day: run.day, tasks: failed };
    handledDay = "";
    // Released too, in case this instance stops before they go well.
    await run.db.deleteFrom("daily_run").where("day", "=", run.day).execute();
  };

  return async (c, next) => {
    await next();
    const { db, clock, filesDir } = c.var;
    const run = { db, clock, filesDir, day: businessDay(clock()) };
    if (run.day === handledDay) return;
    handledDay = run.day;
    // Nobody waits for this, so with the database broken it must not take the server down: the next request tries.
    void runDay(run).catch((error: unknown) => {
      console.error(`Daily tasks of ${run.day} failed:`, error);
      handledDay = "";
    });
  };
};

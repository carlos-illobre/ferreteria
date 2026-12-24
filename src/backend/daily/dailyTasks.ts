// ADR-0037: the daily tasks, one file per task in this folder exporting `dailyTask` (a DailyTask), found by glob
// so a feature adds its file and edits nothing shared. Its tests' helpers (*Fixtures.ts) are no task.
import type { DailyTasks } from "./runDailyTasks";

export const dailyTasks: DailyTasks = import.meta.glob(
  ["./*.ts", "!./dailyTasks.ts", "!./runDailyTasks.ts", "!./*.test.ts", "!./*Fixtures.ts"],
  { eager: true },
);

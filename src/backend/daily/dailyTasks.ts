// ADR-0037: the daily tasks, one file per task in this folder exporting `dailyTask` (a DailyTask), found by glob
// so a feature adds its file and edits nothing shared.
import type { DailyTasks } from "./runDailyTasks";

export const dailyTasks: DailyTasks = import.meta.glob(
  ["./*.ts", "!./dailyTasks.ts", "!./runDailyTasks.ts", "!./*.test.ts"],
  { eager: true },
);

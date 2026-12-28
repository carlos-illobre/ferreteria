// What the backups' timer reads before arming (RF-CF-09, ADR-0048 §6): the shop's hours and the settings in use, and
// when the last scheduled copy and the last restore test started (any end: one that failed or found no changes was
// still done; a manual copy is not one of the hours; one
// dated ahead is of a clock that was ahead and is back: taken for the last, none would be made until then, RNF-33).
import type { Kysely } from "kysely";
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import type { BackupOperation } from "@shared/backup/types";
import { readShopHours } from "@backend/app/readShopHours";
import type { Database } from "@backend/db/schema";
import { latestDate } from "./latestDate";
import type { LastTasks, TaskSchedule } from "./nextTask";
import { readBackupSettings } from "./readBackupSettings";

const lastStart = async (
  db: Kysely<Database>,
  operation: BackupOperation,
  now: Date,
): Promise<Date | null> => {
  const row = await db
    .selectFrom("backup_run")
    .select(({ fn }) => fn.max("started_at").as("startedAt"))
    .where("operation", "=", operation)
    .where("started_at", "<=", latestDate(now))
    .where((where) => where.or([where("copy_kind", "is", null), where("copy_kind", "!=", "manual")]))
    .executeTakeFirstOrThrow();
  return row.startedAt ? new Date(row.startedAt) : null;
};

export const timerInputs = async (
  db: Kysely<Database>,
  environment: BackupEnvironment,
  now: Date,
): Promise<{ schedule: TaskSchedule; last: LastTasks }> => {
  const hours = await readShopHours(db);
  const settings = await readBackupSettings(db, environment);
  const last = { copy: await lastStart(db, "copy", now), test: await lastStart(db, "test", now) };
  return { schedule: { hours, settings }, last };
};

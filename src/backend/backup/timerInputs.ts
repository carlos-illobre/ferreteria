// What the backups' timer reads before arming (RF-CF-09, ADR-0048 §6): the shop's hours and the settings in use, and
// when the last scheduled copy and the last restore test started (any end: one that failed or found no changes was
// still done; a manual copy is not one of the hours). The hours are read here as admin/readShopHours reads them: a
// backend folder imports no other but the common ones.
import type { Kysely } from "kysely";
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import type { BackupOperation } from "@shared/backup/types";
import { shopHoursOf, shopHoursParamIds } from "@shared/shopHours/shopHoursParams";
import type { Database } from "@backend/db/schema";
import type { LastTasks, TaskSchedule } from "./nextTask";
import { readBackupSettings } from "./readBackupSettings";

const lastStart = async (db: Kysely<Database>, operation: BackupOperation): Promise<Date | null> => {
  const row = await db
    .selectFrom("backup_run")
    .select(({ fn }) => fn.max("started_at").as("startedAt"))
    .where("operation", "=", operation)
    .where((where) => where.or([where("copy_kind", "is", null), where("copy_kind", "!=", "manual")]))
    .executeTakeFirstOrThrow();
  return row.startedAt ? new Date(row.startedAt) : null;
};

export const timerInputs = async (
  db: Kysely<Database>,
  environment: BackupEnvironment,
): Promise<{ schedule: TaskSchedule; last: LastTasks }> => {
  const rows = await db
    .selectFrom("param")
    .select(["id", "value_e4"])
    .where("id", "in", shopHoursParamIds)
    .execute();
  const hours = shopHoursOf(Object.fromEntries(rows.map(({ id, value_e4 }) => [id, value_e4 / 10_000])));
  const settings = await readBackupSettings(db, environment);
  const last = { copy: await lastStart(db, "copy"), test: await lastStart(db, "test") };
  return { schedule: { hours, settings }, last };
};

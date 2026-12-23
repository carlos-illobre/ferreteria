// RF-CF-04, ADR-0048 §8: the backup settings in use, from param (value_e4, ten-thousandths of the unit) or the
// initial value of the server's environment, each kept within its range.
import type { Kysely } from "kysely";
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import { backupSettings, type BackupSettingValues } from "@shared/backup/backupSettings";
import { backupSettingValues } from "@shared/backup/backupSettingValue";
import type { Database } from "@backend/db/schema";

export const readBackupSettings = async (
  db: Kysely<Database>,
  environment: BackupEnvironment,
): Promise<BackupSettingValues> => {
  const rows = await db
    .selectFrom("param")
    .select(["id", "value_e4"])
    .where("id", "in", Object.keys(backupSettings))
    .execute();
  const stored = Object.fromEntries(rows.map(({ id, value_e4 }) => [id, value_e4 / 10_000]));
  return backupSettingValues(stored, environment);
};

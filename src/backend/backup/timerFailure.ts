// The timer of the copies failed (S5 SRV-6): a reading that arms it, or a copy that could not even start. It goes to the
// service's log and to Anomalías as any unexpected failure (RF-AN-05); and once it has failed for as long as the
// setting «Avisar si hay cambios sin copiar», with something done in the app since the last good copy (its audit),
// it opens «Hay cambios sin copiar» for whoever holds backups.view (RF-CF-13). It never throws.
import type { Kysely } from "kysely";
import { uncopiedAlertHours } from "@shared/backup/backupSettings";
import type { BackupEnvironment } from "@shared/backup/backupEnvironment";
import { recordFailure } from "@backend/app/recordFailure";
import type { Database } from "@backend/db/schema";
import type { CopyContext } from "./copyRun";
import { lastGoodCopy } from "./lastGoodCopy";
import { readBackupSettings } from "./readBackupSettings";
import { uncopiedAlert } from "./uncopiedAlert";

const hourMs = 3_600_000;

export interface TimerFailure {
  environment: BackupEnvironment;
  // The first failure since it last armed.
  since: Date;
  error: unknown;
}

const hasChanges = async (db: Kysely<Database>, since: string): Promise<boolean> =>
  (await db.selectFrom("audit_entry").select("id").where("at", ">", since).executeTakeFirst()) !== undefined;

const alertUncopied = async (
  { db, clock }: CopyContext,
  { environment, since }: TimerFailure,
): Promise<void> => {
  const now = clock();
  const alertHours = uncopiedAlertHours(await readBackupSettings(db, environment));
  if (now.getTime() - since.getTime() < alertHours * hourMs) return;
  const last = await lastGoodCopy(db, now);
  if (last && (await hasChanges(db, last.finishedAt))) await uncopiedAlert(db, { last, alertHours, now });
};

export const timerFailure = async (context: CopyContext, failure: TimerFailure): Promise<void> => {
  console.error("The backups' timer failed; it tries again in a few minutes:", failure.error);
  await recordFailure(context, { where: "copias de seguridad", error: failure.error });
  await alertUncopied(context, failure).catch((error: unknown) =>
    console.error("The changes left uncopied could not be told:", error),
  );
};

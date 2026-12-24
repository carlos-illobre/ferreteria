// The seam of the backup problems (ADR-0048 §11.10, RF-CF-13; plan C5): a run that failed ends with its reason, and an
// alert with no run (changes not copied, a size that jumps, a copy missing from Drive, Drive cut by Google) is a
// row of its own. Both stay in backup_run, where the state and the record of «Copias de seguridad» show them, and
// open their anomaly for whoever holds backups.manage (ADR-0052 §2).
import type { Kysely } from "kysely";
import * as v from "valibot";
import { backupReasons, type BackupReason, type BackupReasonParams } from "@shared/backup/backupReasons";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { emptyRun } from "./emptyRun";
import { openBackupAnomaly, type BackupAnomaly } from "./openBackupAnomaly";

export interface BackupProblem<R extends BackupReason> {
  reason: R;
  params: BackupReasonParams<R>;
  now: Date;
  // The run that failed; without it, the problem is an alert.
  runId?: string;
  // What its anomaly stores, asked once the problem is in backup_run; null: it opens none.
  anomaly: () => Promise<BackupAnomaly | null>;
}

// The id of the run that failed, or of the alert's new row.
const store = async <R extends BackupReason>(
  db: Kysely<Database>,
  { reason, params, now, runId }: BackupProblem<R>,
): Promise<string> => {
  const schema: v.GenericSchema = backupReasons[reason].params;
  const stored = { reason, reason_params: JSON.stringify(v.parse(schema, params)) };
  const at = now.toISOString();
  if (runId !== undefined) {
    await db
      .updateTable("backup_run")
      .set({ ...stored, status: "failed", busy: null, finished_at: at })
      .where("id", "=", runId)
      .execute();
    return runId;
  }
  const id = newId(now);
  await db
    .insertInto("backup_run")
    .values({
      ...emptyRun,
      ...stored,
      id,
      operation: "alert",
      copy_kind: null,
      status: "done",
      busy: null,
      started_at: at,
      finished_at: at,
      is_notified: 1,
    })
    .execute();
  return id;
};

export const reportBackupProblem = async <R extends BackupReason>(
  db: Kysely<Database>,
  problem: BackupProblem<R>,
): Promise<void> => {
  const runId = await store(db, problem);
  await openBackupAnomaly(db, { anomaly: problem.anomaly, runId, now: problem.now });
};

// The seam of the backup problems (ADR-0048 §11.10, RF-CF-13; plan C5): a run that failed ends with its reason, and an
// alert with no run (changes not copied, a size that jumps, a copy missing from Drive, Drive cut by Google) is a
// row of its own. Both stay in backup_run, where the state and the record of «Copias de seguridad» show them;
// opening their anomaly comes with «Anomalías por permiso» (C17).
import type { Kysely } from "kysely";
import * as v from "valibot";
import { backupReasons, type BackupReason, type BackupReasonParams } from "@shared/backup/backupReasons";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";

export interface BackupProblem<R extends BackupReason> {
  reason: R;
  params: BackupReasonParams<R>;
  now: Date;
  // The run that failed; without it, the problem is an alert.
  runId?: string;
}

export const reportBackupProblem = async <R extends BackupReason>(
  db: Kysely<Database>,
  { reason, params, now, runId }: BackupProblem<R>,
): Promise<void> => {
  const schema: v.GenericSchema = backupReasons[reason].params;
  const stored = { reason, reason_params: JSON.stringify(v.parse(schema, params)) };
  const at = now.toISOString();
  if (runId !== undefined) {
    await db
      .updateTable("backup_run")
      .set({ ...stored, status: "failed", busy: null, finished_at: at })
      .where("id", "=", runId)
      .execute();
    return;
  }
  await db
    .insertInto("backup_run")
    .values({
      ...stored,
      id: newId(now),
      operation: "alert",
      copy_kind: null,
      status: "done",
      busy: null,
      started_at: at,
      finished_at: at,
      file_name: null,
      drive_file_id: null,
      size_bytes: null,
      raw_bytes: null,
      sha256: null,
      raw_sha256: null,
      trashed_at: null,
      is_notified: 1,
    })
    .execute();
};

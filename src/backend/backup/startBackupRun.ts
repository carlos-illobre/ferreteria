// ADR-0048 §6, RF-CF-09: one copy or restore test at a time. The conditional insert takes the one slot (backup_run.busy
// is unique) or takes nothing, so with two instances or two requests only one starts; the other gets null.
import type { Kysely } from "kysely";
import type { BackupCopyKind } from "@shared/backup/types";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";

export type StartedRun =
  { operation: "copy"; copyKind: BackupCopyKind } | { operation: "test"; copyKind: null };

// The id of the run just started, or null when another one is still running.
export const startBackupRun = async (
  db: Kysely<Database>,
  { run, now }: { run: StartedRun; now: Date },
): Promise<string | null> => {
  const id = newId(now);
  const { numInsertedOrUpdatedRows } = await db
    .insertInto("backup_run")
    .values({
      id,
      operation: run.operation,
      copy_kind: run.copyKind,
      status: "running",
      busy: 1,
      started_at: now.toISOString(),
      finished_at: null,
      file_name: null,
      drive_file_id: null,
      size_bytes: null,
      raw_bytes: null,
      sha256: null,
      raw_sha256: null,
      reason: null,
      reason_params: null,
      trashed_at: null,
      is_notified: 1,
    })
    .onConflict((conflict) => conflict.column("busy").doNothing())
    .executeTakeFirstOrThrow();
  return numInsertedOrUpdatedRows === 0n ? null : id;
};

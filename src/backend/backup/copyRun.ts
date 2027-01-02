// What one copy needs while it runs (ADR-0048 §9), and how it ends in backup_run.
import type { BackupCopyKind, BackupRunStatus } from "@shared/backup/types";
import type { StartContext } from "@backend/app/featureModules";
import type { Database } from "@backend/db/schema";
import type { CopyTarget } from "./copyTarget";
import type { DriveDeps } from "./drive/driveFetch";

// The timer (C13), «Hacer una copia ahora» (C16) and the restore command pass the server's env, fetch, the disk's free
// space and the most a copy may decompress to; tests, an invented Google and disk.
export interface CopyContext extends StartContext {
  env: Record<string, string | undefined>;
  google: Pick<DriveDeps, "fetch" | "wait">;
  // The free space of the disk that holds a folder, in percent (ADR-0048 §8).
  freeSpace: (dir: string) => Promise<number>;
  // securityLimits.restoreDatabaseBytes: the restore test and the restore never decompress more (ADR-0048 §10, §12).
  restoreBytes: number;
}

export interface CopyRun extends CopyContext {
  target: CopyTarget;
  kind: BackupCopyKind;
  runId: string;
  startedAt: Date;
  // data/backup-tmp/: the snapshot and its .db.gz, deleted when the copy ends.
  work: string;
}

type RunColumns = Database["backup_run"];

export type RunEnd = { status: Extract<BackupRunStatus, "done" | "unchanged"> } & Partial<
  Pick<
    RunColumns,
    | "file_name"
    | "drive_file_id"
    | "size_bytes"
    | "sha256"
    | "base_name"
    | "reason"
    | "reason_params"
    | "keep_count"
    | "keep_until"
  >
>;

export const endRun = async (run: CopyRun, end: RunEnd): Promise<void> => {
  await run.db
    .updateTable("backup_run")
    .set({ ...end, busy: null, finished_at: run.clock().toISOString() })
    .where("id", "=", run.runId)
    .execute();
};

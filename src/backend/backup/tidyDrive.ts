// What follows a good copy in each Drive that took it (ADR-0048 §9.4, §9.5 and §16): the folder's list against backup_run, the ends of the activity's
// chain the last copies kept against the database (S4 SRV-5), then the retention. The
// copy is already good: if Drive fails here, nothing more is taken out and the problem stays as an alert, with Drive's
// reason; the next copy tries again. No copy failed, so it opens no anomaly (§11.10).
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { CopyRun } from "./copyRun";
import { compareAuditEnds } from "./auditEnds";
import { compareDriveCopies } from "./driveCopies";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import { reportBackupProblem } from "./reportBackupProblem";
import { trimCopies } from "./trimCopies";

interface Tidying {
  slot: number;
  drive: DriveClient;
  folderId: string;
  settings: BackupSettingValues;
  // The good copy that Drive just took: never taken out.
  lastId: string;
}

// RF-CF-31: what is left in it, for the screen.
const keepSpace = async (
  run: CopyRun,
  slot: number,
  { usedBytes, limitBytes }: { usedBytes: number; limitBytes: number | null },
): Promise<void> => {
  const seen = {
    free_bytes: limitBytes === null ? null : Math.max(0, limitBytes - usedBytes),
    seen_at: run.clock().toISOString(),
  };
  await run.db
    .insertInto("backup_drive_space")
    .values({ slot, files_pending: null, files_reason: null, ...seen })
    .onConflict((conflict) => conflict.column("slot").doUpdateSet(seen))
    .execute();
};

export const tidyDrive = async (
  run: CopyRun,
  { slot, drive, folderId, settings, lastId }: Tidying,
): Promise<void> => {
  try {
    const listed = await drive.list(folderId);
    await compareDriveCopies(run, { slot, listed, lastId });
    await compareAuditEnds(run, { drive, listed });
    await trimCopies(run, { slot, drive, listed, settings, lastId });
    await keepSpace(run, slot, await drive.space());
  } catch (error) {
    if (!(error instanceof DriveError)) throw error;
    await reportBackupProblem(run.db, {
      reason: error.reason,
      params: {},
      now: run.clock(),
      anomaly: async () => null,
    });
  }
};

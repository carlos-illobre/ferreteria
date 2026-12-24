// What follows a good copy (ADR-0048 §9.4 and §9.5): the folder's list against backup_run, the ends of the activity's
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
  drive: DriveClient;
  folderId: string;
  settings: BackupSettingValues;
}

export const tidyDrive = async (run: CopyRun, { drive, folderId, settings }: Tidying): Promise<void> => {
  try {
    const listed = await drive.list(folderId);
    await compareDriveCopies(run, listed);
    await compareAuditEnds(run, { drive, listed });
    await trimCopies(run, { drive, listed, settings });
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

// What the restore command needs (ADR-0048 §12): the live database (only read: the settings and the folder), the
// server's env and Google, today's migrations and where it tells the terminal. And the copies of this server's folder
// in Drive, opened as the copies open it.
import type { Migration } from "kysely/migration";
import { secretsDirOf } from "@backend/app/secretFiles";
import type { CopyContext } from "./copyRun";
import type { CopyTarget } from "./copyTarget";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import { openDrive } from "./drive/openDrive";
import { readBackupSettings } from "./readBackupSettings";
import { restoreCopies, type RestoreCopy } from "./restoreCopies";

// A restore builds no snapshot on the server's disk: it does not ask for its free space.
export interface RestoreContext extends Omit<CopyContext, "freeSpace"> {
  migrations: Record<string, Migration>;
  print: (line: string) => void;
}

export interface RestoreRun extends RestoreContext {
  target: CopyTarget;
}

export const driveCopiesOf = async (
  run: RestoreRun,
): Promise<{ drive: DriveClient; copies: RestoreCopy[] }> => {
  const connection = await run.db.selectFrom("backup_drive").select("folder_id").executeTakeFirst();
  if (!connection?.folder_id) throw new DriveError("notConnected");
  const settings = await readBackupSettings(run.db, run.target.environment);
  const secretsDir = secretsDirOf(run.filesDir);
  const drive = await openDrive({ ...run.google, settings, env: run.env, secretsDir });
  return { drive, copies: restoreCopies(run.target, await drive.list(connection.folder_id)) };
};

// Tells the terminal why not, and answers that it did not go.
export const refuse = (run: RestoreRun, text: string): false => {
  run.print(text);
  return false;
};

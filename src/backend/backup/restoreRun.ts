// What the restore command needs (ADR-0048 §12): the live database (only read: the settings, the folder, the copies'
// SHA-256 and who was removed), the server's env, Google and its disk, today's migrations and where it tells the
// terminal; and what it restores: this app's copies of the environment its installation restores (RF-CF-24). And the
// copies of this server's folder in Drive, opened as the copies open it.
import type { Migration } from "kysely/migration";
import { secretsDirOf } from "@backend/app/secretFiles";
import type { CopyContext } from "./copyRun";
import type { RestoreTarget } from "./copyTarget";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import { hasRoom } from "./hasRoom";
import { openDrive } from "./drive/openDrive";
import { readBackupSettings } from "./readBackupSettings";
import { restoreCopies, type RestoreCopy } from "./restoreCopies";

export interface RestoreContext extends CopyContext {
  migrations: Record<string, Migration>;
  print: (line: string) => void;
  // The free and the total bytes of the disk that holds a folder (ADR-0057 §3 «Disco»).
  disk: (dir: string) => Promise<{ freeBytes: number; totalBytes: number }>;
}

export interface RestoreRun extends RestoreContext {
  target: RestoreTarget;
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

// Before a copy is decompressed beside the live database, the free space of a copy (ADR-0048 §8): without it, it
// says so and answers that it did not go.
export const hasRoomToRestore = async (run: RestoreRun): Promise<boolean> => {
  const settings = await readBackupSettings(run.db, run.target.environment);
  if (await hasRoom(run, settings)) return true;
  return refuse(
    run,
    `No hay lugar en el servidor para comprobar la copia: hace falta al menos un ${settings.backupFreeSpacePercent} % del disco libre. Liberá espacio y volvé a intentar. No se tocó nada.`,
  );
};

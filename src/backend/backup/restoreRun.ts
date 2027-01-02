// What the restore command needs (ADR-0048 §12): the live database (only read: the settings, the folder, the copies'
// SHA-256 and who was removed), the server's env, Google and its disk, today's migrations and where it tells the
// terminal; and what it restores: this app's copies of the environment its installation restores (RF-CF-24). And the
// copies of every Google Drive of this server that answers (ADR-0048 §16).
import type { Migration } from "kysely/migration";
import { backupReasons } from "@shared/backup/backupReasons";
import { driveName } from "@shared/backup/driveSlots";
import type { CopyContext } from "./copyRun";
import type { RestoreTarget } from "./copyTarget";
import { driveFolders, type DriveFolders } from "./driveFolders";
import { hasRoom } from "./hasRoom";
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
  // Where an incremental copy is put together (wholeDirOf).
  wholeDir: string;
}

export const driveCopiesOf = async (
  run: RestoreRun,
): Promise<{ folders: DriveFolders; copies: RestoreCopy[] }> => {
  const settings = await readBackupSettings(run.db, run.target.environment);
  const folders = await driveFolders(run, settings);
  const { opened, failed } = await folders.all();
  for (const { slot, error } of failed)
    run.print(`No se pudo mirar ${driveName(slot)}: ${backupReasons[error.reason].text({})}`);
  return { folders, copies: restoreCopies(run.target, opened) };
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

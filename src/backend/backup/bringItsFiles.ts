// RF-CF-32, RF-CF-14, ADR-0048 §17: the files a copy went with, brought to data/files/ when it is restored, where nothing is overwritten: a file is
// named by what it has. Whatever happens with them, the database is restored: what names one that is not there is left without it.
import { dirname } from "node:path";
import { openDatabase } from "@backend/db/dialect";
import { fileKindsOf } from "./checkCopy";
import { driveFolders, type DriveFolders } from "./driveFolders";
import { readBackupSettings } from "./readBackupSettings";
import { bringFiles } from "./restoreFiles";
import type { RestoreRun } from "./restoreRun";

const noRoom =
  "No hay lugar en el servidor para traer todos los archivos de la copia: liberá espacio y volvé a restaurarla.";

// file: the copy, already checked and up to date. Preproduction has no Drive (ADR-0057 §5).
export const bringItsFiles = async (run: RestoreRun, manifest: Buffer, file: string): Promise<void> => {
  const kinds = fileKindsOf(manifest);
  if (kinds.length === 0 || run.target.installation === "preproduccion") return;
  const settings = await readBackupSettings(run.db, run.target.environment);
  const restored = openDatabase(file);
  try {
    const folders = (): Promise<DriveFolders> => driveFolders(run, settings);
    const hasRoomFor = async (bytes: number): Promise<boolean> => {
      const { freeBytes, totalBytes } = await run.disk(dirname(run.filesDir));
      return freeBytes - bytes >= (totalBytes * settings.backupFreeSpacePercent) / 100;
    };
    const bringing = { folders, filesDir: run.filesDir, kinds, hasRoomFor };
    const { brought, missing, isFull } = await bringFiles(restored, bringing);
    run.print(`Archivos que faltaban en el servidor y se trajeron de Google Drive: ${brought}.`);
    if (isFull) run.print(noRoom);
    else if (missing > 0)
      run.print(`No están en Google Drive ${missing} archivos: lo que los nombra queda sin ellos.`);
  } finally {
    await restored.destroy();
  }
};

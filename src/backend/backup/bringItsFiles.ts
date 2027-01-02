// RF-CF-32, RF-CF-14, ADR-0048 §17: the files a copy went with, brought to data/files/ when it is restored, where nothing is overwritten: a file is
// named by what it has. Whatever happens with them, the database is restored: what names one that is not there is left without it.
import { openDatabase } from "@backend/db/dialect";
import { fileKindsOf } from "./checkCopy";
import { driveFolders } from "./driveFolders";
import { readBackupSettings } from "./readBackupSettings";
import { bringFiles } from "./restoreFiles";
import type { RestoreRun } from "./restoreRun";

// file: the copy, already checked and up to date. Preproduction has no Drive (ADR-0057 §5).
export const bringItsFiles = async (run: RestoreRun, manifest: Buffer, file: string): Promise<void> => {
  const kinds = fileKindsOf(manifest);
  if (kinds.length === 0 || run.target.installation === "preproduccion") return;
  const settings = await readBackupSettings(run.db, run.target.environment);
  const restored = openDatabase(file);
  try {
    const bringing = { folders: () => driveFolders(run, settings), filesDir: run.filesDir, kinds };
    const { brought, missing } = await bringFiles(restored, bringing);
    run.print(`Archivos que faltaban en el servidor y se trajeron de Google Drive: ${brought}.`);
    if (missing > 0)
      run.print(`No están en Google Drive ${missing} archivos: lo que los nombra queda sin ellos.`);
  } finally {
    await restored.destroy();
  }
};

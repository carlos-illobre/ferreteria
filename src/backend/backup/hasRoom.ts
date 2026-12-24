// Whether the server's disk has room for the copies' work (ADR-0048 §8, §10 and §12): at least the free space of
// the settings («Espacio libre mínimo en el servidor») on the disk that holds the data. A copy asks it before its
// snapshot; the restore test, `probar` and the restore before they decompress a copy beside the live database.
import { dirname } from "node:path";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { CopyContext } from "./copyRun";

export const hasRoom = async (
  context: Pick<CopyContext, "filesDir" | "freeSpace">,
  settings: BackupSettingValues,
): Promise<boolean> =>
  (await context.freeSpace(dirname(context.filesDir))) >= settings.backupFreeSpacePercent;

// Whether the server's disk has room for the copies' work (ADR-0048 §8, §10 and §12): at least the free space of
// the settings («Espacio libre mínimo en el servidor») on the disk that holds the data. `probar`
// and the restore ask it before they decompress a copy beside the live database; a copy and the restore test, which
// open an anomaly without it, ask roomLack.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { CopyContext } from "./copyRun";
import { roomLack } from "./roomLack";

export const hasRoom = async (
  context: Pick<CopyContext, "filesDir" | "freeSpace">,
  settings: BackupSettingValues,
): Promise<boolean> => (await roomLack(context, settings)) === null;

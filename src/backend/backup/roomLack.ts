// How much the server's disk lacks for the copies' work (ADR-0048 §8): null with at least the free space of the
// settings («Espacio libre mínimo en el servidor») on the disk that holds the data; if not, what there is and what
// is asked, for the anomaly (RF-CF-13).
import { dirname } from "node:path";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { CopyContext } from "./copyRun";

export interface RoomLack {
  freePercent: number;
  neededPercent: number;
}

export const roomLack = async (
  context: Pick<CopyContext, "filesDir" | "freeSpace">,
  { backupFreeSpacePercent: neededPercent }: BackupSettingValues,
): Promise<RoomLack | null> => {
  const free = await context.freeSpace(dirname(context.filesDir));
  return free >= neededPercent ? null : { freePercent: Math.floor(free), neededPercent };
};

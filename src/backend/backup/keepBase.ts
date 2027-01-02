// RF-CF-34: a full copy just made stays on the server for the incremental ones after it, only while they are chosen.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { CopyRun } from "./copyRun";
import { localBase } from "./localBase";
import type { PackedCopy } from "./prepareCopy";

export const keepBase = async (
  run: CopyRun,
  settings: BackupSettingValues,
  copy: PackedCopy,
): Promise<void> => {
  if (settings.backupIncremental === 0) return localBase.forget(run.filesDir);
  if (!copy.base) await localBase.keep(run.filesDir, copy.bytes);
};

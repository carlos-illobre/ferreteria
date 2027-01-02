// RF-CF-34: a full copy just made stays on the server for the incremental ones after it, only while they are chosen. The copy is
// already good in Google Drive: if it cannot be kept (no room), that is told and the next one is a full one.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { recordFailure } from "@backend/app/recordFailure";
import type { CopyRun } from "./copyRun";
import { localBase } from "./localBase";
import type { PackedCopy } from "./prepareCopy";

const keep = async (run: CopyRun, settings: BackupSettingValues, copy: PackedCopy): Promise<void> => {
  if (settings.backupIncremental === 0) return localBase.forget(run.filesDir);
  if (!copy.base) await localBase.keep(run.filesDir, copy.bytes);
};

export const keepBase = (run: CopyRun, settings: BackupSettingValues, copy: PackedCopy): Promise<void> =>
  keep(run, settings, copy).catch(async (error: unknown) => {
    console.error("The last full copy could not be kept on the server:", error);
    await recordFailure(run, { where: "copias de seguridad", error });
  });

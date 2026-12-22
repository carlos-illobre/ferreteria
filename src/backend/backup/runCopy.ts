// One copy of the database to Drive (RF-CF-06, RF-CF-09, RF-CF-11, RF-CF-13, ADR-0048 §4, §6 and §9), for the timer
// (C13) and «Hacer una copia ahora» (C16): one at a time; first the mark and the room, then the snapshot (nothing
// uploaded when it did not change), the checks, the upload checked against Drive and its .json. Whatever happens, the
// temporary files go; a failure ends the run with its reason and frees the slot for the next one.
import { rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { BackupCopyKind } from "@shared/backup/types";
import { secretsDirOf } from "@backend/app/secretFiles";
import { alertSizeJump, copyFailed } from "./copyProblems";
import { endRun, type CopyContext, type CopyRun } from "./copyRun";
import { copyTargetOf } from "./copyTarget";
import { openDrive } from "./drive/openDrive";
import { lastGoodCopy } from "./lastGoodCopy";
import { prepareCopy } from "./prepareCopy";
import { readBackupSettings } from "./readBackupSettings";
import { checkedFolder, sendCopy } from "./sendCopy";
import { startBackupRun } from "./startBackupRun";

// busy: another copy or test is running; unconfigured: the server lacks BACKUP_APP or BACKUP_ENVIRONMENT.
export type CopyOutcome = "done" | "unchanged" | "failed" | "busy" | "unconfigured";

const makeCopy = async (run: CopyRun): Promise<"done" | "unchanged"> => {
  const settings = await readBackupSettings(run.db, run.target.environment);
  const secretsDir = secretsDirOf(run.filesDir);
  const drive = await openDrive({ ...run.google, settings, env: run.env, secretsDir });
  const folder = await checkedFolder(run, drive);
  const last = await lastGoodCopy(run.db);
  const copy = await prepareCopy(run, { settings, last });
  if (copy.isUnchanged) {
    await endRun(run, { status: "unchanged" });
    return "unchanged";
  }
  const sent = await sendCopy(run, { drive, folder, copy });
  const sizeBytes = copy.bytes.length;
  await endRun(run, {
    status: "done",
    file_name: sent.name,
    drive_file_id: sent.id,
    size_bytes: sizeBytes,
    sha256: copy.sha256,
  });
  await alertSizeJump(run, { settings, last, sizeBytes });
  return "done";
};

export const runCopy = async (context: CopyContext, kind: BackupCopyKind): Promise<CopyOutcome> => {
  const target = copyTargetOf(context.env);
  if (!target) return "unconfigured";
  const startedAt = context.clock();
  const runId = await startBackupRun(context.db, {
    run: { operation: "copy", copyKind: kind },
    now: startedAt,
  });
  if (runId === null) return "busy";
  const work = join(dirname(context.filesDir), "backup-tmp");
  const run: CopyRun = { ...context, target, kind, runId, startedAt, work };
  try {
    return await makeCopy(run);
  } catch (error) {
    await copyFailed(run, error);
    return "failed";
  } finally {
    await rm(work, { recursive: true, force: true });
  }
};

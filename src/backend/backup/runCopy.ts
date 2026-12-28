// One copy of the database to Drive (RF-CF-06, RF-CF-09, RF-CF-11, RF-CF-13, ADR-0048 §4, §6 and §9), for the timer
// (C13) and «Hacer una copia ahora» (C16): one at a time; first the mark and the room, then the snapshot (nothing
// uploaded when it did not change), the checks, the upload checked against Drive and its .json. Whatever happens, the
// temporary files go; a failure ends the run with its reason and frees the slot for the next one. Its kind comes from
// what asks for it and the copies before (copyKind); after a good one, Drive's list and the retention (tidyDrive).
import { rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { secretsDirOf } from "@backend/app/secretFiles";
import { copyKindOf, pastRuns, type CopyRequest } from "./copyKind";
import { noticeAnnualSoon, noticeSafekeep } from "./copyNotices";
import { alertSizeJump, copyFailed } from "./copyProblems";
import { endRun, type CopyContext, type CopyRun } from "./copyRun";
import { copyTargetOf } from "./copyTarget";
import { openDrive } from "./drive/openDrive";
import { lastGoodCopy } from "./lastGoodCopy";
import { leftRuns } from "./leftRuns";
import { prepareCopy } from "./prepareCopy";
import { readBackupSettings } from "./readBackupSettings";
import { keepOf } from "./retention";
import { checkedFolder, sendCopy } from "./sendCopy";
import { startBackupRun } from "./startBackupRun";
import { tidyDrive } from "./tidyDrive";

// busy: another copy or test is running; unconfigured: the server lacks BACKUP_APP or BACKUP_ENVIRONMENT.
export type CopyOutcome = "done" | "unchanged" | "failed" | "busy" | "unconfigured";

const makeCopy = async (run: CopyRun, settings: BackupSettingValues): Promise<"done" | "unchanged"> => {
  const secretsDir = secretsDirOf(run.filesDir);
  const drive = await openDrive({ ...run.google, settings, env: run.env, secretsDir });
  const folder = await checkedFolder(run, drive);
  const last = await lastGoodCopy(run.db, run.startedAt);
  const copy = await prepareCopy(run, { settings, last });
  if (copy.isUnchanged) {
    await endRun(run, { status: "unchanged" });
    return "unchanged";
  }
  const keep = keepOf({ kind: run.kind, startedAt: run.startedAt.toISOString() }, settings);
  const sent = await sendCopy(run, { drive, folder, copy, keep });
  const sizeBytes = copy.bytes.length;
  await endRun(run, {
    status: "done",
    file_name: sent.name,
    drive_file_id: sent.id,
    size_bytes: sizeBytes,
    sha256: copy.sha256,
    keep_count: keep.keepCount,
    keep_until: keep.keepUntil,
  });
  await alertSizeJump(run, { settings, last, sizeBytes });
  await tidyDrive(run, { drive, folderId: folder.folderId, settings });
  await noticeSafekeep(run, run.kind);
  return "done";
};

// ADR-0048 §7: the annual soon deleted is looked for on every scheduled copy that did not fail.
const copyWithNotices = async (
  run: CopyRun,
  settings: BackupSettingValues,
): Promise<"done" | "unchanged"> => {
  const outcome = await makeCopy(run, settings);
  if (run.kind !== "manual") await noticeAnnualSoon(run, settings);
  return outcome;
};

const finishCopy = async (run: CopyRun, settings: BackupSettingValues): Promise<CopyOutcome> => {
  try {
    return await copyWithNotices(run, settings);
  } catch (error) {
    await copyFailed(run, error).catch(leftRuns.keep(run.runId));
    return "failed";
  } finally {
    await rm(run.work, { recursive: true, force: true });
  }
};

// A copy that took the slot, and the rest of it on its way; or why none started.
export type StartedCopy = { done: Promise<CopyOutcome> } | "busy" | "unconfigured";

// «Hacer una copia ahora» answers once the copy holds the slot, so the state already shows it running (C16).
export const startCopy = async (context: CopyContext, request: CopyRequest): Promise<StartedCopy> => {
  const target = copyTargetOf(context.env);
  if (!target) return "unconfigured";
  const startedAt = context.clock();
  const settings = await readBackupSettings(context.db, target.environment);
  const runs = await pastRuns(context.db, startedAt);
  const kind = copyKindOf(request, { now: startedAt.toISOString(), runs, settings });
  const runId = await startBackupRun(context.db, {
    run: { operation: "copy", copyKind: kind },
    now: startedAt,
  });
  if (runId === null) return "busy";
  const work = join(dirname(context.filesDir), "backup-tmp");
  return { done: finishCopy({ ...context, target, kind, runId, startedAt, work }, settings) };
};

export const runCopy = async (context: CopyContext, request: CopyRequest): Promise<CopyOutcome> => {
  const started = await startCopy(context, request);
  return typeof started === "string" ? started : started.done;
};

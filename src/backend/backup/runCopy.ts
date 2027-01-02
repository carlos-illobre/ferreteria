// One copy of the database to every Google Drive (RF-CF-31, RF-CF-06, RF-CF-09, RF-CF-11, RF-CF-13, ADR-0048 §4, §6 and §9), for the timer
// (C13) and «Hacer una copia ahora» (C16): one at a time; first the mark and the room, then the snapshot (nothing
// uploaded when it did not change), the checks, the upload checked against Drive and its .json. Whatever happens, the
// temporary files go; a failure ends the run with its reason and frees the slot for the next one. Its kind comes from
// what asks for it and the copies before (copyKind). With nothing changed it only goes where the last good one is not (sendToDrives).
import { rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { recordFailure } from "@backend/app/recordFailure";
import { copyKindOf, pastRuns, type CopyRequest } from "./copyKind";
import { noticeAnnualSoon } from "./copyNotices";
import { copyFailed } from "./copyProblems";
import { endRun, type CopyContext, type CopyRun } from "./copyRun";
import { copyTargetOf } from "./copyTarget";
import { keptCopies } from "./keptCopies";
import { lastGoodCopy, type GoodCopy } from "./lastGoodCopy";
import { leftRuns } from "./leftRuns";
import { openDrives, type ReadyDrive } from "./openDrives";
import { packCopy, takeCopySnapshot, type PackedCopy } from "./prepareCopy";
import { readBackupSettings } from "./readBackupSettings";
import { arrivedIn } from "./arrivedIn";
import { neededFiles, noteNeeded } from "./neededFiles";
import { sendFiles } from "./sendFiles";
import { completeLast, makeNew } from "./sendToDrives";
import { startBackupRun } from "./startBackupRun";
import { tellMissed } from "./tellMissed";

// busy: another copy or test is running; unconfigured: the server lacks BACKUP_APP or BACKUP_ENVIRONMENT.
export type CopyOutcome = "done" | "unchanged" | "failed" | "busy" | "unconfigured";

// What is left for after the copy: its files, to the Drives that opened.
interface FilingRun extends CopyRun {
  filing: { drives: readonly ReadyDrive[] };
}

// The Drives that do not have the last good copy.
const lackingOf = async (run: CopyRun, ready: readonly ReadyDrive[], last: GoodCopy) => {
  const kept = (await keptCopies(run.db)).filter(({ id }) => id === last.id);
  return ready.filter((drive) => !kept.some(({ slot }) => slot === drive.slot));
};

const makeCopy = async (run: FilingRun, settings: BackupSettingValues): Promise<"done" | "unchanged"> => {
  const opened = await openDrives(run, settings);
  const last = await lastGoodCopy(run.db, run.startedAt);
  const snapshot = await takeCopySnapshot(run, { settings, last });
  const names = await neededFiles(snapshot.file, settings);
  const slots = opened.ready.map(({ slot }) => slot);
  // Before the copy is kept: nothing it needs is taken out meanwhile.
  const note = (at: string): Promise<void> =>
    noteNeeded(run.db, { slots, names, at, filesDir: run.filesDir });
  const makeOne = async (copy: PackedCopy): Promise<"done"> => {
    await note(run.startedAt.toISOString());
    return makeNew(run, opened, { settings, last, copy });
  };
  run.filing.drives = opened.ready;
  if (!snapshot.isUnchanged || !last) return makeOne(await packCopy(snapshot));
  await note(last.startedAt);
  const lacking = await lackingOf(run, opened.ready, last);
  const upToDate = opened.ready.filter((drive) => !lacking.includes(drive));
  await arrivedIn(run, upToDate);
  if (lacking.length === 0) {
    await endRun(run, { status: "unchanged" });
    await tellMissed(run, opened.missed);
    return "unchanged";
  }
  const copy = await packCopy(snapshot);
  // Compressed otherwise (another version of the server) it would not be the same file: it is a new copy.
  return copy.sha256 === last.sha256
    ? completeLast(run, { ...opened, ready: lacking }, { settings, last, copy })
    : makeOne(copy);
};

// ADR-0048 §7: the annual soon deleted is looked for on every scheduled copy that did not fail.
const copyWithNotices = async (
  run: FilingRun,
  settings: BackupSettingValues,
): Promise<"done" | "unchanged"> => {
  const outcome = await makeCopy(run, settings);
  if (run.kind !== "manual") await noticeAnnualSoon(run, settings);
  return outcome;
};

const finishCopy = async (run: FilingRun, settings: BackupSettingValues): Promise<CopyOutcome> => {
  try {
    return await copyWithNotices(run, settings);
  } catch (error) {
    await copyFailed(run, error).catch(leftRuns.keep(run.runId));
    return "failed";
  } finally {
    await rm(run.work, { recursive: true, force: true });
  }
};

// RF-CF-32: the files go once the copy ended, also when nothing changed: some may be left from before. A fault of theirs is
// told as any other of the copies, and never changes how the copy ended.
const fileAfter = async (run: FilingRun, done: Promise<CopyOutcome>): Promise<void> => {
  const outcome = await done.catch(() => "failed" as const);
  if (outcome === "failed") return;
  await sendFiles(run, run.filing.drives).catch(async (error: unknown) => {
    console.error("The files of a copy could not be sent:", error);
    await recordFailure(run, { where: "copias de seguridad", error });
  });
};

// A copy that took the slot, and the rest of it on its way; then its files. Or why none started.
export type StartedCopy = { done: Promise<CopyOutcome>; files: Promise<void> } | "busy" | "unconfigured";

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
  const run = { ...context, target, kind, runId, startedAt, work, filing: { drives: [] } };
  const done = finishCopy(run, settings);
  return { done, files: fileAfter(run, done) };
};

export const runCopy = async (context: CopyContext, request: CopyRequest): Promise<CopyOutcome> => {
  const started = await startCopy(context, request);
  return typeof started === "string" ? started : started.done;
};

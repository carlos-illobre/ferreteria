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
import { openDrives, type OpenedDrives, type ReadyDrive } from "./openDrives";
import { loseIncrementals } from "./loseIncrementals";
import { packIncremental } from "./packIncremental";
import { packCopy, takeCopySnapshot, type PackedCopy, type TakenSnapshot } from "./prepareCopy";
import { readBackupSettings } from "./readBackupSettings";
import { arrivedIn } from "./arrivedIn";
import { baseFor, baseNamed, type Base, type BaseFound } from "./baseFor";
import { keepBase } from "./keepBase";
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

// The copy of that snapshot: against that full one, if it serves, or a full one.
const packed = async (snapshot: TakenSnapshot, base: Base | null): Promise<PackedCopy> =>
  (base && (await packIncremental(snapshot, base))) ?? packCopy(snapshot);

interface Made {
  settings: BackupSettingValues;
  opened: OpenedDrives;
  snapshot: TakenSnapshot;
  last: GoodCopy | null;
  note: (at: string) => Promise<void>;
}

// found: what an incremental one would be made against. Without it, or with it gone, a full one; the incremental ones that
// needed the one gone stop counting.
const makeOne = async (run: FilingRun, made: Made, found?: BaseFound): Promise<"done"> => {
  const { settings, snapshot, last } = made;
  await made.note(run.startedAt.toISOString());
  const { base, lostIn, lostName, opened } = found ?? (await baseFor(run, settings, made.opened));
  if (lostIn !== null && lostName) await loseIncrementals(run, { slot: lostIn, baseName: lostName });
  const copy = await packed(snapshot, base);
  const outcome = await makeNew(run, opened, { settings, last, copy, lostIn });
  await keepBase(run, settings, copy);
  return outcome;
};

// The Drives that lack the last one; the others are up to date.
const lackingLast = async (run: FilingRun, { opened }: Made, last: GoodCopy): Promise<ReadyDrive[]> => {
  const lacking = await lackingOf(run, opened.ready, last);
  const upToDate = opened.ready.filter((drive) => !lacking.includes(drive));
  await arrivedIn(run, upToDate);
  return lacking;
};

const endUnchanged = async (run: FilingRun, { opened }: Made): Promise<"unchanged"> => {
  await endRun(run, { status: "unchanged" });
  await tellMissed(run, opened.missed);
  return "unchanged";
};

// Nothing changed since the last one: only to the Drives that do not have it. An incremental one whose full one is no longer
// right somewhere does not serve: a full one is made.
const sendLast = async (run: FilingRun, all: Made, last: GoodCopy): Promise<"done" | "unchanged"> => {
  const { settings, snapshot } = all;
  const found = await baseNamed(run, all.opened, last.baseName);
  const { opened } = found;
  const made = { ...all, opened };
  if (found.lostName) return makeOne(run, made, found);
  await made.note(last.startedAt);
  const lacking = await lackingLast(run, made, last);
  if (lacking.length === 0) return endUnchanged(run, made);
  const copy = await packed(snapshot, found.base);
  // Made otherwise (another version of the server) it would not be the same file: it is a new copy.
  return copy.sha256 === last.sha256
    ? completeLast(run, { ...opened, ready: lacking }, { settings, last, copy })
    : makeOne(run, made);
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
  run.filing.drives = opened.ready;
  const made = { settings, opened, snapshot, last, note };
  return snapshot.isUnchanged && last ? sendLast(run, made, last) : makeOne(run, made);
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

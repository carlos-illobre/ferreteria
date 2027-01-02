// The automatic restore test (RF-CF-18, RF-CF-13, ADR-0048 §10), for the timer (C13): one at a time with the copies,
// and only with the free space of a copy (§8), it downloads the last good copy and the oldest one kept, checks each
// (checkCopy, against its backup_run's SHA-256 too) in data/restore-test/, never beside the live database, and times
// both together. Each copy that fails, and a test slower than the setting, go
// through reportBackupProblem saying which and why. Whatever happens, what it downloaded goes.
import { mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Migration } from "kysely/migration";
import { driveSlots } from "@shared/backup/driveSlots";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { migrationFiles } from "@backend/db/migrationFiles";
import { openDatabase } from "@backend/db/dialect";
import { checkCopy, fileKindsOf } from "./checkCopy";
import type { CopyContext } from "./copyRun";
import { copyTargetOf } from "./copyTarget";
import { DriveError } from "./drive/driveError";
import { driveFolders, type DriveFolders, type OpenedFolder } from "./driveFolders";
import { connectedSlots, forgetCutDrive } from "./drives";
import { leftRuns } from "./leftRuns";
import { readBackupSettings } from "./readBackupSettings";
import { lackingFiles } from "./restoreFiles";
import { roomLack } from "./roomLack";
import { manifestNameOf } from "./copyNames";
import { wholeCopy } from "./wholeCopy";
import { startBackupRun } from "./startBackupRun";
import { testedCopies, type TestedCopy } from "./testedCopies";
import { alertSlow, endTest, testStopped } from "./testProblems";
import type { FailedCopy, TestRun } from "./testRun";

// busy: a copy or another test is running; noCopies: no good copy to test yet; unconfigured: the server lacks
// BACKUP_APP or BACKUP_ENVIRONMENT.
export type TestOutcome = "done" | "failed" | "busy" | "noCopies" | "unconfigured";

type Failure = Pick<FailedCopy, "reason" | "count">;

// RF-CF-32: the files it needs, once they were all sent; while some are left, the test says it did not look at them.
const lackIn = async (
  run: TestRun,
  { folder, manifest, file }: { folder: OpenedFolder; manifest: Buffer; file: string },
): Promise<Failure | null> => {
  const kinds = fileKindsOf(manifest);
  if (kinds.length === 0) return null;
  const left = await run.db
    .selectFrom("backup_drive_space")
    .select("files_pending")
    .where("slot", "=", folder.slot)
    .executeTakeFirst();
  if (left?.files_pending !== 0) {
    run.unchecked.isAny = true;
    return null;
  }
  const copy = openDatabase(file);
  try {
    const count = await lackingFiles(copy, folder, kinds);
    return count > 0 ? { reason: "testFilesMissing", count } : null;
  } finally {
    await copy.destroy();
  }
};

// What a copy of a Drive lacks to be restored; null: nothing.
const testIn = async (
  run: TestRun,
  folder: OpenedFolder,
  { copy, driveFileId }: { copy: TestedCopy; driveFileId: string },
): Promise<Failure | null> => {
  const { drive, files } = folder;
  await rm(run.work, { recursive: true, force: true });
  await mkdir(run.work, { recursive: true });
  const { target, migrations, restoreBytes: maxBytes } = run;
  const fileOf = files.find(({ id }) => id === driveFileId) ?? (await drive.file(driveFileId));
  const manifestOf = files.find(({ name }) => name === manifestNameOf(copy.fileName));
  const taken = { drive, files, copy: fileOf, manifest: manifestOf, sha256: copy.sha256 };
  const whole = await wholeCopy({ ...taken, workDir: run.work, maxBytes });
  if (typeof whole === "string") return { reason: whole as FailedCopy["reason"] };
  const file = join(run.work, "copy.db");
  const { manifest } = whole;
  const failure = await checkCopy({ ...whole, file, migrations, target, maxBytes });
  // In this server's own folder, a .json of another app or environment is a copy changed in Drive.
  if (failure) return { reason: failure === "otherTarget" ? "testDownloadChanged" : failure };
  return lackIn(run, { folder, manifest, file });
};

// From the first Drive that answers; each test starts by the next one, so in time all of them are tested (RF-CF-31).
// Drive's download (C7) gives the whole copy in memory (Buffer): enough for today's size. Before copies near
// ~100 MB, download by parts to a file instead.
const testOne = async (run: TestRun, folders: DriveFolders, copy: TestedCopy): Promise<FailedCopy[]> => {
  const inTurn = (slot: number): number => (slot >= folders.startAt ? slot : slot + 100);
  const places = [...copy.places].sort((one, other) => inTurn(one.slot) - inTurn(other.slot));
  return folders.fromAny(places, async (folder, { driveFileId, slot }) => {
    const failure = await testIn(run, folder, { copy, driveFileId });
    return failure ? [{ copy, slot, ...failure }] : [];
  });
};

const testAll = async (run: TestRun, settings: BackupSettingValues): Promise<FailedCopy[]> => {
  const folders = await driveFolders(run, settings);
  const failed: FailedCopy[] = [];
  for (const copy of await testedCopies(run.db, { now: run.startedAt, slots: folders.slots }))
    failed.push(...(await testOne(run, folders, copy)));
  return failed;
};

const test = async (run: TestRun): Promise<"done" | "failed"> => {
  const settings = await readBackupSettings(run.db, run.target.environment);
  const room = await roomLack(run, settings);
  if (room) return testStopped(run, "noSpace", { room });
  const failed = await testAll(run, settings);
  await endTest(run, failed);
  await alertSlow(run, settings);
  return failed.length === 0 ? "done" : "failed";
};

const testFailed = async (run: TestRun, error: unknown): Promise<"failed"> => {
  if (error instanceof DriveError) {
    const { reason, slot } = error;
    if (reason === "accessCut") await forgetCutDrive(run, slot);
    return testStopped(run, reason, { slot });
  }
  console.error("A restore test failed:", error);
  return testStopped(run, "testFailed");
};

type NotStarted = Exclude<TestOutcome, "done" | "failed">;

const startTest = async (
  context: CopyContext,
  migrations: Record<string, Migration>,
): Promise<TestRun | NotStarted> => {
  const target = copyTargetOf(context.env);
  if (!target) return "unconfigured";
  const startedAt = context.clock();
  const slots = await connectedSlots(context.filesDir);
  // Without any connected it is told, as a copy is.
  const tested = { now: startedAt, slots: slots.length > 0 ? slots : driveSlots };
  if ((await testedCopies(context.db, tested)).length === 0) return "noCopies";
  const runId = await startBackupRun(context.db, {
    run: { operation: "test", copyKind: null },
    now: startedAt,
  });
  if (runId === null) return "busy";
  const work = join(dirname(context.filesDir), "restore-test");
  return { ...context, target, runId, startedAt, work, migrations, unchecked: { isAny: false } };
};

export const runRestoreTest = async (
  context: CopyContext,
  migrations: Record<string, Migration> = migrationFiles,
): Promise<TestOutcome> => {
  const run = await startTest(context, migrations);
  if (typeof run === "string") return run;
  try {
    return await test(run);
  } catch (error) {
    return await testFailed(run, error).catch(leftRuns.keep(run.runId));
  } finally {
    await rm(run.work, { recursive: true, force: true });
  }
};

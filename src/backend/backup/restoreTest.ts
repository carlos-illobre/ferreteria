// The automatic restore test (RF-CF-18, RF-CF-13, ADR-0048 §10), for the timer (C13): one at a time with the copies,
// and only with the free space of a copy (§8), it downloads the last good copy and the oldest one kept, checks each
// (checkCopy, against its backup_run's SHA-256 too) in data/restore-test/, never beside the live database, and times
// both together. Each copy that fails, and a test slower than the setting, go
// through reportBackupProblem saying which and why. Whatever happens, what it downloaded goes.
import { mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Migration } from "kysely/migration";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { secretsDirOf } from "@backend/app/secretFiles";
import { migrationFiles } from "@backend/db/migrationFiles";
import { checkCopy, type CopyCheckFailure } from "./checkCopy";
import type { CopyContext } from "./copyRun";
import { copyTargetOf, type CopyTarget } from "./copyTarget";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import type { DriveFile } from "./drive/driveFile";
import { openDrive } from "./drive/openDrive";
import { forgetCutDrive } from "./forgetCutDrive";
import { hasRoom } from "./hasRoom";
import { readBackupSettings } from "./readBackupSettings";
import { reportBackupProblem } from "./reportBackupProblem";
import { startBackupRun } from "./startBackupRun";
import { copyWords, testedCopies, type TestedCopy } from "./testedCopies";

// busy: a copy or another test is running; noCopies: no good copy to test yet; unconfigured: the server lacks
// BACKUP_APP or BACKUP_ENVIRONMENT.
export type TestOutcome = "done" | "failed" | "busy" | "noCopies" | "unconfigured";

interface TestRun extends CopyContext {
  target: CopyTarget;
  runId: string;
  startedAt: Date;
  // data/restore-test/: each downloaded copy while it is checked.
  work: string;
  migrations: Record<string, Migration>;
}

interface Failed {
  copy: TestedCopy;
  reason: Exclude<CopyCheckFailure, "otherTarget">;
}

const folderOf = async (run: TestRun): Promise<string> => {
  const connection = await run.db.selectFrom("backup_drive").select("folder_id").executeTakeFirst();
  if (!connection?.folder_id) throw new DriveError("notConnected");
  return connection.folder_id;
};

interface Testing {
  drive: DriveClient;
  // The files of the folder, to find each copy's .json.
  files: DriveFile[];
}

// Drive's download (C7) gives the whole copy in memory (Buffer): enough for today's size. Before copies near
// ~100 MB, download by parts to a file instead.
const testOne = async (
  run: TestRun,
  { drive, files }: Testing,
  copy: TestedCopy,
): Promise<Failed["reason"] | null> => {
  await rm(run.work, { recursive: true, force: true });
  await mkdir(run.work, { recursive: true });
  const bytes = await drive.download(copy.driveFileId);
  const manifestName = copy.fileName.replace(/\.db\.gz$/, ".json");
  const manifestFile = files.find(({ name }) => name === manifestName);
  const manifest = manifestFile ? await drive.download(manifestFile.id) : Buffer.alloc(0);
  const file = join(run.work, "copy.db");
  const { target, migrations, restoreBytes: maxBytes } = run;
  const failure = await checkCopy({
    bytes,
    manifest,
    file,
    migrations,
    target,
    sha256: copy.sha256,
    maxBytes,
  });
  // In this server's own folder, a .json of another app or environment is a copy changed in Drive.
  return failure === "otherTarget" ? "testDownloadChanged" : failure;
};

const testAll = async (run: TestRun, settings: BackupSettingValues): Promise<Failed[]> => {
  const drive = await openDrive({
    ...run.google,
    settings,
    env: run.env,
    secretsDir: secretsDirOf(run.filesDir),
  });
  const testing = { drive, files: await drive.list(await folderOf(run)) };
  const failed: Failed[] = [];
  for (const copy of await testedCopies(run.db)) {
    const reason = await testOne(run, testing, copy);
    if (reason) failed.push({ copy, reason });
  }
  return failed;
};

// The first copy that failed ends the run; another one is an alert of its own.
const endTest = async (run: TestRun, failed: Failed[]): Promise<void> => {
  const now = run.clock();
  for (const [index, { copy, reason }] of failed.entries()) {
    const problem = { reason, params: { copy: copyWords(copy) }, now };
    await reportBackupProblem(run.db, index === 0 ? { ...problem, runId: run.runId } : problem);
  }
  await run.db
    .updateTable("backup_run")
    .set({ status: "done", busy: null, finished_at: now.toISOString() })
    .where("id", "=", run.runId)
    .where("busy", "=", 1)
    .execute();
};

const alertSlow = async (run: TestRun, settings: BackupSettingValues): Promise<void> => {
  const now = run.clock();
  const minutes = Math.floor((now.getTime() - run.startedAt.getTime()) / 60_000);
  if (minutes <= settings.backupTestSlowMinutes) return;
  await reportBackupProblem(run.db, { reason: "testSlow", params: { minutes }, now });
};

const noSpace = async (run: TestRun): Promise<"failed"> => {
  await reportBackupProblem(run.db, { runId: run.runId, reason: "noSpace", params: {}, now: run.clock() });
  return "failed";
};

const test = async (run: TestRun): Promise<"done" | "failed"> => {
  const settings = await readBackupSettings(run.db, run.target.environment);
  if (!(await hasRoom(run, settings))) return noSpace(run);
  const failed = await testAll(run, settings);
  await endTest(run, failed);
  await alertSlow(run, settings);
  return failed.length === 0 ? "done" : "failed";
};

const testFailed = async (run: TestRun, error: unknown): Promise<"failed"> => {
  const isDrive = error instanceof DriveError;
  if (!isDrive) console.error("A restore test failed:", error);
  const reason = isDrive ? error.reason : "testFailed";
  await forgetCutDrive(run.filesDir, reason);
  await reportBackupProblem(run.db, { runId: run.runId, reason, params: {}, now: run.clock() });
  return "failed";
};

type NotStarted = Exclude<TestOutcome, "done" | "failed">;

const startTest = async (
  context: CopyContext,
  migrations: Record<string, Migration>,
): Promise<TestRun | NotStarted> => {
  const target = copyTargetOf(context.env);
  if (!target) return "unconfigured";
  if ((await testedCopies(context.db)).length === 0) return "noCopies";
  const startedAt = context.clock();
  const runId = await startBackupRun(context.db, {
    run: { operation: "test", copyKind: null },
    now: startedAt,
  });
  if (runId === null) return "busy";
  const work = join(dirname(context.filesDir), "restore-test");
  return { ...context, target, runId, startedAt, work, migrations };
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
    return await testFailed(run, error);
  } finally {
    await rm(run.work, { recursive: true, force: true });
  }
};

// The problems of a copy, through reportBackupProblem (RF-CF-13, ADR-0048 §9 and §11.10): the copy that failed, with
// its reason; changes left uncopied longer than the setting (known when the failed copy's snapshot was not the last
// good one), once until a copy goes well; and a copy whose size jumps from the last good one, above all if it shrinks.
// Drive cut by Google also disconnects it (forgetCutDrive, ADR-0048 §3).
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { CopyFailure } from "./copyFailure";
import type { CopyRun } from "./copyRun";
import { DriveError } from "./drive/driveError";
import { forgetCutDrive } from "./forgetCutDrive";
import { lastGoodCopy, type GoodCopy } from "./lastGoodCopy";
import { readBackupSettings } from "./readBackupSettings";
import { reportBackupProblem } from "./reportBackupProblem";
import { stoppedAnomaly, type StopReason } from "./stoppedAnomaly";

const hourMs = 3_600_000;

const reasonOf = (error: unknown): StopReason => {
  if (error instanceof DriveError || error instanceof CopyFailure) return error.reason;
  console.error("A backup copy failed:", error);
  return "copyFailed";
};

const isAlerted = async (run: CopyRun, since: string): Promise<boolean> =>
  (await run.db
    .selectFrom("backup_run")
    .select("id")
    .where("reason", "=", "uncopiedChanges")
    .where("started_at", ">", since)
    .executeTakeFirst()) !== undefined;

// The hours since the last good copy, when this failed copy saw changes after it.
const uncopiedHours = async (run: CopyRun, last: GoodCopy | null): Promise<number | null> => {
  const mine = await run.db
    .selectFrom("backup_run")
    .select("raw_sha256")
    .where("id", "=", run.runId)
    .executeTakeFirstOrThrow();
  if (!last || mine.raw_sha256 === null || mine.raw_sha256 === last.rawSha256) return null;
  return Math.floor((run.clock().getTime() - Date.parse(last.finishedAt)) / hourMs);
};

const alertUncopied = async (run: CopyRun): Promise<void> => {
  const last = await lastGoodCopy(run.db);
  const hours = await uncopiedHours(run, last);
  const { backupUncopiedHours } = await readBackupSettings(run.db, run.target.environment);
  if (!last || hours === null || hours < backupUncopiedHours || (await isAlerted(run, last.finishedAt)))
    return;
  const data = { hours, alertHours: backupUncopiedHours, lastGoodAt: last.finishedAt };
  await reportBackupProblem(run.db, {
    reason: "uncopiedChanges",
    params: { hours },
    now: run.clock(),
    anomaly: async () => ({ type: "backupUncopied", data }),
  });
};

export const copyFailed = async (run: CopyRun, error: unknown): Promise<void> => {
  const reason = reasonOf(error);
  await forgetCutDrive(run.filesDir, reason);
  const room = error instanceof CopyFailure ? error.room : null;
  const startedAt = run.startedAt.toISOString();
  await reportBackupProblem(run.db, {
    runId: run.runId,
    reason,
    params: {},
    now: run.clock(),
    anomaly: () => stoppedAnomaly(run.db, { operation: "copy", startedAt, reason, room }),
  });
  await alertUncopied(run);
};

interface Compared {
  settings: BackupSettingValues;
  last: GoodCopy | null;
  sizeBytes: number;
}

export const alertSizeJump = async (run: CopyRun, { settings, last, sizeBytes }: Compared): Promise<void> => {
  if (!last) return;
  const percent = Math.min(
    Math.round((Math.abs(sizeBytes - last.sizeBytes) / last.sizeBytes) * 100),
    1_000_000,
  );
  if (percent <= settings.backupSizeJumpPercent) return;
  const params = { percent, isSmaller: sizeBytes < last.sizeBytes };
  const startedAt = run.startedAt.toISOString();
  const data = { startedAt, beforeBytes: last.sizeBytes, bytes: sizeBytes, percent };
  await reportBackupProblem(run.db, {
    reason: "sizeJump",
    params,
    now: run.clock(),
    anomaly: async () => ({ type: "backupSizeJump", data }),
  });
};

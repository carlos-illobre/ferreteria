// The problems of a copy, through reportBackupProblem (RF-CF-13, ADR-0048 §9 and §11.10): the copy that failed, with
// its reason; changes left uncopied longer than the setting (known when the failed copy's snapshot was not the last
// good one), once until a copy goes well; and a copy whose size jumps from the last good one, above all if it shrinks.
// Drive cut by Google also disconnects it (tellMissed, ADR-0048 §3); each other one cut is told too (RF-CF-31).
import { uncopiedAlertHours, type BackupSettingValues } from "@shared/backup/backupSettings";
import { CopyFailure } from "./copyFailure";
import type { CopyRun } from "./copyRun";
import { DriveError } from "./drive/driveError";
import { DrivesFailed, type MissedDrive } from "./openDrives";
import { keepMissed, tellCut } from "./tellMissed";
import { lastGoodCopy, type GoodCopy } from "./lastGoodCopy";
import { readBackupSettings } from "./readBackupSettings";
import type { PackedCopy } from "./prepareCopy";
import { reportBackupProblem } from "./reportBackupProblem";
import { stoppedAnomaly, type StopReason } from "./stoppedAnomaly";
import { uncopiedAlert } from "./uncopiedAlert";

const reasonOf = (error: unknown): StopReason => {
  if (error instanceof DriveError || error instanceof CopyFailure) return error.reason;
  console.error("A backup copy failed:", error);
  return "copyFailed";
};

// Whether this failed copy saw changes after the last good one.
const sawChanges = async (run: CopyRun, last: GoodCopy): Promise<boolean> => {
  const mine = await run.db
    .selectFrom("backup_run")
    .select("raw_sha256")
    .where("id", "=", run.runId)
    .executeTakeFirstOrThrow();
  return mine.raw_sha256 !== null && mine.raw_sha256 !== last.rawSha256;
};

const alertUncopied = async (run: CopyRun): Promise<void> => {
  const last = await lastGoodCopy(run.db, run.clock());
  if (!last || !(await sawChanges(run, last))) return;
  const alertHours = uncopiedAlertHours(await readBackupSettings(run.db, run.target.environment));
  await uncopiedAlert(run.db, { last, alertHours, now: run.clock() });
};

export const copyFailed = async (run: CopyRun, error: unknown): Promise<void> => {
  const missed: readonly MissedDrive[] = error instanceof DrivesFailed ? error.missed : [];
  const [first, ...others] = missed;
  const reason = first?.reason ?? reasonOf(error);
  await keepMissed(run, missed);
  const room = error instanceof CopyFailure ? error.room : null;
  const startedAt = run.startedAt.toISOString();
  await reportBackupProblem(run.db, {
    runId: run.runId,
    reason,
    params: {},
    now: run.clock(),
    anomaly: () => stoppedAnomaly(run.db, { operation: "copy", startedAt, reason, room, slot: first?.slot }),
  });
  await tellCut(run, others);
  await alertUncopied(run);
};

interface Compared {
  settings: BackupSettingValues;
  last: GoodCopy | null;
  copy: PackedCopy;
}

interface Sizes {
  beforeBytes: number;
  bytes: number;
}

// Two full ones, by what they take; with an incremental one between, by the database in each. null: not known.
const sizesOf = (last: GoodCopy, copy: PackedCopy): Sizes | null => {
  if (!last.baseName && !copy.base) return { beforeBytes: last.sizeBytes, bytes: copy.bytes.length };
  return last.rawBytes === null ? null : { beforeBytes: last.rawBytes, bytes: copy.raw.bytes };
};

export const alertSizeJump = async (run: CopyRun, { settings, last, copy }: Compared): Promise<void> => {
  const sizes = last && sizesOf(last, copy);
  if (!sizes) return;
  const { beforeBytes, bytes } = sizes;
  const percent = Math.min(Math.round((Math.abs(bytes - beforeBytes) / beforeBytes) * 100), 1_000_000);
  if (percent <= settings.backupSizeJumpPercent) return;
  const params = { percent, isSmaller: bytes < beforeBytes };
  const startedAt = run.startedAt.toISOString();
  const data = { startedAt, beforeBytes, bytes, percent };
  await reportBackupProblem(run.db, {
    reason: "sizeJump",
    params,
    now: run.clock(),
    anomaly: async () => ({ type: "backupSizeJump", data }),
  });
};

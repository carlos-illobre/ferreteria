// How a restore test ends (RF-CF-18, RF-CF-13, ADR-0048 §10 and §11.10), through reportBackupProblem: each copy that
// failed with its reason, a test slower than the setting, and one that stopped before judging any copy.
import { driveName } from "@shared/backup/driveSlots";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { BackupAnomaly } from "./openBackupAnomaly";
import { reportBackupProblem } from "./reportBackupProblem";
import { stoppedAnomaly, type StoppedRun, type StopReason } from "./stoppedAnomaly";
import { copyWords } from "./testedCopies";
import type { FailedCopy, TestRun } from "./testRun";

// A test that did not look at the files says so. One that already ended with a failure stays as it is.
const endWell = async (run: TestRun, now: Date): Promise<void> => {
  const unchecked = { reason: "testFilesUnchecked", reason_params: "{}" };
  await run.db
    .updateTable("backup_run")
    .set({
      ...{ status: "done", busy: null, finished_at: now.toISOString() },
      ...(run.unchecked.isAny && unchecked),
    })
    .where("id", "=", run.runId)
    .where("busy", "=", 1)
    .execute();
};

// The first copy that failed ends the run; another one is an alert of its own.
export const endTest = async (run: TestRun, failed: FailedCopy[]): Promise<void> => {
  const now = run.clock();
  for (const [index, { copy, reason, slot, count = 0 }] of failed.entries()) {
    const { copyKind, startedAt: copyAt } = copy;
    const data = {
      ...{ isCopyBad: true as const, startedAt: run.startedAt.toISOString() },
      ...{ reason, copyKind, copyAt },
    };
    const anomaly = async (): Promise<BackupAnomaly> => ({ type: "backupTestFailed", data });
    const problem = {
      reason,
      // Each reason takes what it needs of them.
      params: { copy: `${copyWords(copy)}${slot === 1 ? "" : ` (en ${driveName(slot)})`}`, count },
      now,
      anomaly,
    };
    await reportBackupProblem(run.db, index === 0 ? { ...problem, runId: run.runId } : problem);
  }
  await endWell(run, now);
};

export const alertSlow = async (run: TestRun, settings: BackupSettingValues): Promise<void> => {
  const now = run.clock();
  const minutes = Math.floor((now.getTime() - run.startedAt.getTime()) / 60_000);
  const alertMinutes = settings.backupTestSlowMinutes;
  if (minutes <= alertMinutes) return;
  const data = { startedAt: run.startedAt.toISOString(), minutes, alertMinutes };
  await reportBackupProblem(run.db, {
    reason: "testSlow",
    params: { minutes },
    now,
    anomaly: async () => ({ type: "backupTestSlow", data }),
  });
};

export const testStopped = async (
  run: TestRun,
  reason: StopReason,
  at: Pick<StoppedRun, "room" | "slot"> = {},
): Promise<"failed"> => {
  const startedAt = run.startedAt.toISOString();
  await reportBackupProblem(run.db, {
    runId: run.runId,
    reason,
    params: {},
    now: run.clock(),
    anomaly: () => stoppedAnomaly(run.db, { operation: "test", startedAt, reason, ...at }),
  });
  return "failed";
};

// RF-CF-31, RF-CF-13, ADR-0048 §16: a copy that did not get to one of the Google Drives: kept with its reason, and told once
// until one gets there again (the copies are good, in another Drive). One cut by Google is disconnected and is its own
// anomaly, as when it was the only one.
import { missPlace, missedCopies } from "./copyPlaces";
import type { CopyRun } from "./copyRun";
import { forgetCutDrive } from "./drives";
import { keptCopies } from "./keptCopies";
import type { MissedDrive } from "./openDrives";
import { reportBackupProblem } from "./reportBackupProblem";
import type { stopReasons } from "@shared/backup/backupAnomalyKinds";

type Missed = readonly MissedDrive[];
type KeptReason = (typeof stopReasons)[number];

export const keepMissed = async (run: CopyRun, missed: Missed): Promise<void> => {
  for (const { slot, reason } of missed) {
    await missPlace(run.db, { runId: run.runId, slot }, reason);
    if (reason === "accessCut") await forgetCutDrive(run, slot);
  }
};

export const tellCut = async (run: CopyRun, missed: Missed): Promise<void> => {
  for (const { slot } of missed.filter(({ reason }) => reason === "accessCut"))
    await reportBackupProblem(run.db, {
      reason: "accessCut",
      params: {},
      now: run.clock(),
      anomaly: async () => ({ type: "backupDriveCut", data: { drive: slot } }),
    });
};

// When the last copy that is in that Drive started; null: none.
const lastIn = async (run: CopyRun, slot: number): Promise<string | null> => {
  const own = (await keptCopies(run.db)).filter((copy) => copy.slot === slot);
  return (
    own
      .map(({ startedAt }) => startedAt)
      .sort()
      .at(-1) ?? null
  );
};

const tellOne = async (run: CopyRun, slot: number, reason: KeptReason): Promise<void> => {
  const lastGoodAt = await lastIn(run, slot);
  const since = (await missedCopies(run.db)).filter(
    (copy) => copy.slot === slot && (lastGoodAt === null || copy.startedAt > lastGoodAt),
  );
  // This one is already kept: another before it was told.
  if (since.length > 1) return;
  await reportBackupProblem(run.db, {
    reason: "driveMissed",
    params: { drive: slot },
    now: run.clock(),
    anomaly: async () => ({
      type: "backupDriveMissed",
      data: { drive: slot, startedAt: run.startedAt.toISOString(), reason, lastGoodAt },
      key: `driveMissed:${slot}:${lastGoodAt ?? "never"}`,
    }),
  });
};

// The copy is good, but not in these.
export const tellMissed = async (run: CopyRun, missed: Missed): Promise<void> => {
  await keepMissed(run, missed);
  await tellCut(run, missed);
  for (const { slot, reason } of missed) if (reason !== "accessCut") await tellOne(run, slot, reason);
};

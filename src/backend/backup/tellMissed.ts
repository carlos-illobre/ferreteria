// RF-CF-31, RF-CF-13, ADR-0048 §16: a copy that did not get to one of the Google Drives: kept with its reason, and told once
// until one gets there again (the copies are good, in another Drive). One cut by Google is disconnected and is its own
// anomaly, as when it was the only one.
import { missPlace } from "./copyPlaces";
import type { CopyRun } from "./copyRun";
import { driveRowOf, forgetCutDrive } from "./drives";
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

const later = (one: string | null | undefined, other: string | null | undefined): string | null =>
  [one, other].reduce<string | null>((last, at) => (at && (!last || at > last) ? at : last), null);

// Since when what it misses is news: the last time it was up to date, or connected; null: never.
const newsSince = async (run: CopyRun, slot: number, lastGoodAt: string | null): Promise<string | null> => {
  const space = await run.db
    .selectFrom("backup_drive_space")
    .select("arrived_at")
    .where("slot", "=", slot)
    .executeTakeFirst();
  const row = await driveRowOf(run.db, slot);
  // After a restore only its copies say it.
  return later(space?.arrived_at ?? lastGoodAt, row?.connectedAt);
};

// Told, not only missed: a copy no Drive took is told as that, and one cut by Google too.
const isTold = async (run: CopyRun, slot: number, since: string | null): Promise<boolean> =>
  Boolean(
    await run.db
      .selectFrom("backup_run")
      .select("id")
      .where("operation", "=", "alert")
      .where("reason", "=", "driveMissed")
      .where("reason_params", "=", JSON.stringify({ drive: slot }))
      .where("started_at", ">=", since ?? "")
      .executeTakeFirst(),
  );

const tellOne = async (run: CopyRun, slot: number, reason: KeptReason): Promise<void> => {
  const lastGoodAt = await lastIn(run, slot);
  const since = await newsSince(run, slot, lastGoodAt);
  if (await isTold(run, slot, since)) return;
  await reportBackupProblem(run.db, {
    reason: "driveMissed",
    params: { drive: slot },
    now: run.clock(),
    anomaly: async () => ({
      type: "backupDriveMissed",
      data: { drive: slot, startedAt: run.startedAt.toISOString(), reason, lastGoodAt },
      key: `driveMissed:${slot}:${since ?? "never"}`,
    }),
  });
};

// The copy is good, but not in these.
export const tellMissed = async (run: CopyRun, missed: Missed): Promise<void> => {
  await keepMissed(run, missed);
  await tellCut(run, missed);
  for (const { slot, reason } of missed) if (reason !== "accessCut") await tellOne(run, slot, reason);
};

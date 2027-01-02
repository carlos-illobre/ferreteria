// RF-CF-34, RF-CF-13, ADR-0048 §18: with its full copy gone or changed in a Google Drive, no incremental one that needs it can be restored from
// there: from then on they no longer count as kept, and it is told once. Their files stay: if the full one comes back from
// Drive's trash, whoever restores finds them.
import { leavePlace } from "./copyPlaces";
import type { CopyRun } from "./copyRun";
import { keptCopies } from "./keptCopies";
import { reportBackupProblem } from "./reportBackupProblem";

export const loseIncrementals = async (
  run: CopyRun,
  { slot, baseName }: { slot: number; baseName: string },
): Promise<void> => {
  const lost = (await keptCopies(run.db)).filter((copy) => copy.slot === slot && copy.baseName === baseName);
  if (lost.length === 0) return;
  const now = run.clock();
  for (const { id } of lost) await leavePlace(run.db, { runId: id, slot }, { missing_at: now.toISOString() });
  const [{ kind: copyKind, startedAt: copyAt }] = lost as [(typeof lost)[0]];
  await reportBackupProblem(run.db, {
    reason: "incrementalsLost",
    params: { count: lost.length, drive: slot },
    now,
    anomaly: async () => ({
      type: "backupCopyMissing",
      data: { copyKind, copyAt, seenAt: now.toISOString(), drive: slot },
    }),
  });
};

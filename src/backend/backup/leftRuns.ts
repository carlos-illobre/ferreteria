// A copy or a test that ended without being able to write how (the database locked or broken, S5 SRV-6): its row still
// holds the one slot (backup_run.busy), so every next one would find it taken until the server starts again. Kept here,
// in memory, and ended as failed the next time the timer arms; after a restart, freeInterrupted does it.
import type { StartContext } from "@backend/app/featureModules";
import { reportBackupProblem } from "./reportBackupProblem";
import { stoppedAnomaly } from "./stoppedAnomaly";

const left = new Set<string>();

// For the catch of what could not be written: it keeps the run and fails on.
const keep =
  (runId: string) =>
  (error: unknown): never => {
    left.add(runId);
    throw error;
  };

const free = async ({ db, clock }: Pick<StartContext, "db" | "clock">): Promise<void> => {
  if (left.size === 0) return;
  const running = await db
    .selectFrom("backup_run")
    .select(["id", "operation", "started_at as startedAt"])
    .where("busy", "=", 1)
    .where("id", "in", [...left])
    // Only a copy or a test holds the slot (startBackupRun).
    .$narrowType<{ operation: "copy" | "test" }>()
    .execute();
  for (const { id, ...run } of running) {
    const reason = run.operation === "copy" ? "copyFailed" : "testFailed";
    const anomaly = () => stoppedAnomaly(db, { ...run, reason });
    await reportBackupProblem(db, { runId: id, reason, params: {}, now: clock(), anomaly });
  }
  left.clear();
};

export const leftRuns = { keep, free };

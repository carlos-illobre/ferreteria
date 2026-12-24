// At start (plan C9, ADR-0048 §6): a copy or a test that was still running when the server stopped holds the one
// slot (backup_run.busy) and would stop every next one. It ends as failed, with its reason.
import type { StartContext } from "@backend/app/featureModules";
import type { BackupAnomaly } from "./openBackupAnomaly";
import { reportBackupProblem } from "./reportBackupProblem";
import { stoppedAnomaly } from "./stoppedAnomaly";

export const freeInterrupted = async ({ db, clock }: StartContext): Promise<void> => {
  const running = await db
    .selectFrom("backup_run")
    .select(["id", "operation", "started_at as startedAt"])
    .where("busy", "=", 1)
    // Only a copy or a test holds the slot (startBackupRun).
    .$narrowType<{ operation: "copy" | "test" }>()
    .execute();
  for (const { id, ...run } of running) {
    const reason = "interrupted" as const;
    const anomaly = (): Promise<BackupAnomaly> => stoppedAnomaly(db, { ...run, reason });
    await reportBackupProblem(db, { runId: id, reason, params: {}, now: clock(), anomaly });
  }
};

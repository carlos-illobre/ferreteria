// At start (plan C9, ADR-0048 §6): a copy or a test that was still running when the server stopped holds the one
// slot (backup_run.busy) and would stop every next one. It ends as failed, with its reason.
import type { StartContext } from "@backend/app/featureModules";
import { reportBackupProblem } from "./reportBackupProblem";

export const freeInterrupted = async ({ db, clock }: StartContext): Promise<void> => {
  const running = await db.selectFrom("backup_run").select("id").where("busy", "=", 1).execute();
  for (const { id } of running)
    await reportBackupProblem(db, { runId: id, reason: "interrupted", params: {}, now: clock() });
};

// The keys of the actions named («POST /api/x/read») that a process left without an answer when it died (ADR-0054 §8), freed
// so the same request runs again. Only for actions that do no harm done twice: of any other, nobody knows whether it was done.
// Called at start, before serving.
import type { Kysely } from "kysely";
import type { IdempotencyTables } from "./tables";

export const releaseUnanswered = async (
  db: Kysely<IdempotencyTables>,
  requests: readonly string[],
): Promise<void> => {
  await db.deleteFrom("idempotency").where("status", "is", null).where("request", "in", requests).execute();
};

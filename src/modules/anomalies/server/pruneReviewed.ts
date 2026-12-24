// Deleting old reviewed anomalies (ADR-0052 §3, RF-AN-10): only of the kinds declared isPrunedOnceReviewed, only
// those reviewed before the cut, the first reviewed first and at most max of them, in one statement. An open one, one
// that closed by itself and every other kind stay. The host's daily task calls it until it deletes fewer than max.
import type { Kysely } from "kysely";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";

export interface ReviewedLimits {
  // Instant as reviewed_at is written.
  before: string;
  max: number;
}

export const pruneReviewed = async (
  db: Kysely<AnomalyTables>,
  { kinds }: Pick<AnomalySetup, "kinds">,
  { before, max }: ReviewedLimits,
): Promise<number> => {
  const pruned = [...kinds.values()].filter((kind) => kind.isPrunedOnceReviewed).map(({ id }) => id);
  if (pruned.length === 0) return 0;
  const old = db
    .selectFrom("anomaly")
    .select("id")
    .where("type", "in", pruned)
    .where("reviewed_at", "<", before)
    .orderBy("reviewed_at")
    .limit(max);
  const { numDeletedRows } = await db.deleteFrom("anomaly").where("id", "in", old).executeTakeFirstOrThrow();
  return Number(numDeletedRows);
};

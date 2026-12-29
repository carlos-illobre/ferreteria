// ADR-0060 §5 (RF-SC-16): what stopped a review when someone wanted to record it joins its reasons: they show all together, and
// the next time they are accepted together. Answers them all; undefined when somebody decided it meanwhile.
import type { Kysely } from "kysely";
import { ownTables } from "./ownTables";
import type { OfflineQueueTables } from "./tables";

export const keepReviewOpen = <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  id: string,
  found: string[],
): Promise<string[] | undefined> =>
  ownTables(db)
    .transaction()
    .execute(async (trx) => {
      const row = await trx
        .selectFrom("offline_review")
        .select("reasons")
        .where("id", "=", id)
        .where("decided_at", "is", null)
        .executeTakeFirst();
      if (!row) return undefined;
      const reasons = [...new Set([...(JSON.parse(row.reasons) as string[]), ...found])];
      await trx
        .updateTable("offline_review")
        .set({ reasons: JSON.stringify(reasons) })
        .where("id", "=", id)
        .execute();
      return reasons;
    });

// ADR-0060 §5: what is old goes, at most max rows of each table in one transaction: the reviews already decided, and the keys
// with everything that arrived with them. Both together: while a key is there, what arrived is remembered, so nothing is
// done twice; without the key, nothing of it opens. An undecided review stays, however old.
import type { Kysely } from "kysely";
import type { OfflineQueueTables } from "./tables";

export interface OfflinePruning {
  // Instant: what was decided, or given, before it.
  before: string;
  max: number;
}

// How many rows went.
export const pruneOffline = (
  db: Kysely<OfflineQueueTables>,
  { before, max }: OfflinePruning,
): Promise<number> =>
  db.transaction().execute(async (trx) => {
    const reviews = trx.selectFrom("offline_review").select("id").where("decided_at", "<", before).limit(max);
    const decided = await trx.deleteFrom("offline_review").where("id", "in", reviews).executeTakeFirst();
    const old = trx.selectFrom("offline_key").select("id").where("created_at", "<", before);
    const arrived = trx
      .selectFrom("offline_entry")
      .select("operation_id")
      .where("key_id", "in", old)
      .limit(max);
    const rows = await arrived.select(["key_id", "position"]).execute();
    let entries = 0;
    for (const { key_id, position } of rows) {
      await trx
        .deleteFrom("offline_entry")
        .where("key_id", "=", key_id)
        .where("position", "=", position)
        .execute();
      entries += 1;
    }
    const used = trx.selectFrom("offline_entry").select("key_id");
    const keys = await trx
      .deleteFrom("offline_key")
      .where("id", "in", old.where("id", "not in", used).limit(max))
      .executeTakeFirst();
    return Number(decided.numDeletedRows) + entries + Number(keys.numDeletedRows);
  });

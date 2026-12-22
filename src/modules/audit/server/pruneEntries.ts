// Deleting expired entries (ADR-0050 §7, RF-AU-15): the oldest ones, by seq, written before the cut and at most max
// of them, with their changes and targets, in one transaction. The last one deleted becomes the head's cut
// (pruned_seq, pruned_hash), where verifyChain starts. The host's daily task calls it; nothing is recorded.
import type { Kysely } from "kysely";
import type { AuditTables } from "./tables";

export interface PruneLimits {
  // Instant as the entries' at is written: entries before it are expired.
  before: string;
  max: number;
}

export const pruneEntries = (db: Kysely<AuditTables>, { before, max }: PruneLimits): Promise<number> =>
  db.transaction().execute(async (trx) => {
    const oldest = await trx
      .selectFrom("audit_entry")
      .select(["seq", "hash", "at"])
      .orderBy("seq")
      .limit(max)
      .execute();
    // Only a run from the start, so the chain keeps one cut even if two instants came out of order.
    const kept = oldest.findIndex(({ at }) => at >= before);
    const expired = kept === -1 ? oldest : oldest.slice(0, kept);
    const cut = expired.at(-1);
    if (cut === undefined) return 0;
    const ids = trx.selectFrom("audit_entry").select("id").where("seq", "<=", cut.seq);
    await trx.deleteFrom("audit_change").where("entry_id", "in", ids).execute();
    await trx.deleteFrom("audit_target").where("entry_id", "in", ids).execute();
    await trx.deleteFrom("audit_entry").where("seq", "<=", cut.seq).execute();
    await trx.updateTable("audit_head").set({ pruned_seq: cut.seq, pruned_hash: cut.hash }).execute();
    return expired.length;
  });

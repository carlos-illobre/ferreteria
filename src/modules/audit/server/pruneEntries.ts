// Deleting expired entries (ADR-0050 §7, RF-AU-15): the oldest ones, by seq, written before the cut and at most max
// of them, with their changes and targets, in one transaction. One dated after now (the clock was ahead when it was
// written) says nothing of its age: it goes with the expired ones around it, instead of holding back all after it. The last one deleted becomes the head's cut
// (pruned_seq, pruned_hash), where verifyChain starts. The host's daily task calls it; nothing is recorded.
import type { Kysely } from "kysely";
import type { AuditTables } from "./tables";

export interface PruneLimits {
  // Instant as the entries' at is written: entries before it are expired.
  before: string;
  now: string;
  max: number;
}

interface Cut {
  seq: number;
  hash: string;
}

// The last of the entries that go: only a run from the start, so the chain keeps one cut.
const cutOf = async (
  trx: Kysely<AuditTables>,
  { before, now, max }: PruneLimits,
): Promise<Cut | undefined> => {
  const entries = trx.selectFrom("audit_entry");
  const kept = await entries
    .select("seq")
    .where("at", ">=", before)
    .where("at", "<=", now)
    .orderBy("seq")
    .limit(1)
    .executeTakeFirst();
  const last = await entries
    .select("seq")
    .where("at", "<", before)
    .$if(kept !== undefined, (query) => query.where("seq", "<", Number(kept?.seq)))
    .orderBy("seq", "desc")
    .limit(1)
    .executeTakeFirst();
  if (!last) return undefined;
  const batch = await entries
    .select(["seq", "hash"])
    .where("seq", "<=", last.seq)
    .orderBy("seq")
    .limit(max)
    .execute();
  return batch.at(-1);
};

export const pruneEntries = (db: Kysely<AuditTables>, limits: PruneLimits): Promise<number> =>
  db.transaction().execute(async (trx) => {
    const cut = await cutOf(trx, limits);
    if (cut === undefined) return 0;
    const ids = trx.selectFrom("audit_entry").select("id").where("seq", "<=", cut.seq);
    await trx.deleteFrom("audit_change").where("entry_id", "in", ids).execute();
    await trx.deleteFrom("audit_target").where("entry_id", "in", ids).execute();
    const gone = await trx.deleteFrom("audit_entry").where("seq", "<=", cut.seq).executeTakeFirstOrThrow();
    await trx.updateTable("audit_head").set({ pruned_seq: cut.seq, pruned_hash: cut.hash }).execute();
    return Number(gone.numDeletedRows);
  });

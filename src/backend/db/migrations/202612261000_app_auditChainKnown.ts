// S4 SRV-5 (RF-AU-13, ADR-0050 §6): what the app already knows of the activity's chain, so going back on it shows: the
// head its last check saw (seq and hash) and the cut its own deletion of expired entries left. Nullable columns: they
// add (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  // One column per statement: SQLite adds them one at a time.
  await db.schema.alterTable("audit_chain_check").addColumn("head_seq", "integer").execute();
  await db.schema.alterTable("audit_chain_check").addColumn("head_hash", "text").execute();
  await db.schema.alterTable("audit_chain_check").addColumn("cut_seq", "integer").execute();
  await db.schema.alterTable("audit_chain_check").addColumn("cut_hash", "text").execute();
};

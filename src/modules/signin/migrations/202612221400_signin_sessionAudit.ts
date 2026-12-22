// What the audit reads of a session (ADR-0050 §4, ADR-0053 §8): its ref, set when it starts, and how it last
// confirmed who acts. Nullable columns, so they add without touching the rows (ADR-0021 §3): a session started before
// keeps no ref; null confirmed_with, never confirmed.
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("session").addColumn("ref", "text").execute();
  await db.schema.alterTable("session").addColumn("confirmed_with", "text").execute();
};

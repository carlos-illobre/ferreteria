// RF-US-29 (ADR-0047 §8): until when a session may make changes of power, after the fingerprint or Google again.
// A nullable column: it adds (ADR-0021 §3); null, never confirmed.
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("session").addColumn("confirmed_until", "text").execute();
};

// RNF-33: when the server's clock last jumped, to tell a clock that did from a new database, which has not gone for long either
// (app/isClockTrusted.ts). It adds a column (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("sure_clock").addColumn("jumped_at", "text").execute();
};

// Idempotency-Key (ADR-0028 §6): each saved answer keeps the request it answers («POST /api/sell/sell»), so the
// same key on another action is refused. A nullable column: it adds (ADR-0021 §3); a null never matches.
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("idempotency").addColumn("request", "text").execute();
};

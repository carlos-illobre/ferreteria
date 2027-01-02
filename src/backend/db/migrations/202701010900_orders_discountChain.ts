// RF-CO-05: the discounts of an order, and a line's own, one over what the one before left. Null where there is one or none,
// as in every order until now: the single one, beside it, says it all. It adds columns (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("purchase_order").addColumn("discount_chain", "text").execute();
  await db.schema.alterTable("purchase_order_line").addColumn("discount_chain", "text").execute();
};

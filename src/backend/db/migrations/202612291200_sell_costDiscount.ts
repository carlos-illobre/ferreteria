// RF-PR-14, RF-CC-04: the supplier's discount the stored cost of a sale's line has, beside the one the device sent. Null in
// the lines already recorded: theirs is the one sent. It adds a column (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("sale_line").addColumn("cost_discount_e2", "integer").execute();
};

// RF-VE-10: a barcode taken off a product stays written as taken off, so the supplier's next list, which brings it again,
// does not put it back. It adds a column (ADR-0021 §3).
import type { Kysely } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .alterTable("product_barcode")
    .addColumn("is_removed", "integer", (column) => column.notNull().defaultTo(0))
    .execute();
};

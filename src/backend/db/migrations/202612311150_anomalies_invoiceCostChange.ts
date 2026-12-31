// RF-AN-02, RF-VE-05, ADR-0039 §2: the invoice's price a product was kept with before another took its place («Usar el precio de la
// factura»), for the cost of a sale written after its day. Of the ones replaced before this, nothing is known. It adds a table (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("invoice_cost_change")
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("cost_e4", "integer", (column) => column.notNull())
    .addColumn("list_price_e4", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("day", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("invoice_cost_change_key", ["product_id", "created_at"])
    .modifyEnd(strictTable())
    .execute();
};

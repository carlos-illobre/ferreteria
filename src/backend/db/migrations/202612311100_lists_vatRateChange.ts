// RF-LP-06, RF-LP-07, ADR-0039 §2: the VAT rate a product had before each list that changed it, for the cost of a sale
// written after its day. Of the lists before this, nothing is known: the rate of today. It adds a table (ADR-0021 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("vat_rate_change")
    .addColumn("import_id", "text", (column) => column.notNull().references("list_import.id"))
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("before_e2", "integer", (column) => column.notNull())
    .addPrimaryKeyConstraint("vat_rate_change_key", ["product_id", "import_id"])
    .modifyEnd(strictTable())
    .execute();
};

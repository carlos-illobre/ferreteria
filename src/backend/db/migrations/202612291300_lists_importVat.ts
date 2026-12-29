// RF-LP-06, ADR-0039 §2: whether each import's prices include VAT, for the cost of a sale written after a later list. The
// ones already recorded take what their supplier's products say today. It adds a column (ADR-0021 §3).
import { type Kysely, sql } from "kysely";

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("list_import").addColumn("is_with_vat", "integer").execute();
  await sql`
    UPDATE list_import SET is_with_vat = (
      SELECT max(product.is_list_with_vat) FROM product
      WHERE product.supplier_id = list_import.supplier_id AND product.status IN ('listed', 'notForSale')
    )`.execute(db);
};

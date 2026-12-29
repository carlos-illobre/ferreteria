// RF-LP-06, ADR-0039 §2: whether each import's prices include VAT, for the cost of a sale written after a later list. The
// ones already recorded take what their supplier's products say today. It adds a column (ADR-0021 §3).
import type { Kysely } from "kysely";

interface Tables {
  list_import: { supplier_id: string; is_with_vat: number | null };
  product: { supplier_id: string; is_list_with_vat: number; status: string };
}

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema.alterTable("list_import").addColumn("is_with_vat", "integer").execute();
  await (db as Kysely<Tables>)
    .updateTable("list_import")
    .set((eb) => ({
      is_with_vat: eb
        .selectFrom("product")
        .select((of) => of.fn.max("product.is_list_with_vat").as("vat"))
        .whereRef("product.supplier_id", "=", "list_import.supplier_id")
        .where("product.status", "in", ["listed", "notForSale"]),
    }))
    .execute();
};

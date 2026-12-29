// ADR-0039 §2, RF-CC-04, RF-SC-15: a product's list price, in pesos, when a sale was made: a sale that arrives later may
// find another list in force. Each import keeps what the price was before it (RF-LP-07).
import type { Transaction } from "kysely";
import type { SellProduct } from "@backend/app/sellProducts";
import type { Database } from "@backend/db/schema";

export const listPriceAt = async (
  trx: Transaction<Database>,
  { id, listPrice }: SellProduct,
  at: Date,
): Promise<number> => {
  const next = await trx
    .selectFrom("list_price_change as change")
    .innerJoin("list_import", "list_import.id", "change.import_id")
    .select("change.before_e4")
    .where("change.product_id", "=", id)
    .where("list_import.imported_at", ">", at.toISOString())
    .orderBy("list_import.imported_at")
    .limit(1)
    .executeTakeFirst();
  // Nothing changed since, or it was not in that list.
  return next?.before_e4 ? next.before_e4 / 10_000 : listPrice;
};

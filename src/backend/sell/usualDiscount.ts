// RF-PR-08, RF-PR-14: the discount, in %, a product's supplier usually gives: the one of the last order of the product or,
// without one, of the last order sent to its supplier, which Vender offers; 0 when there is none.
import type { Transaction } from "kysely";
import type { SellProduct } from "@backend/app/sellProducts";
import type { Database } from "@backend/db/schema";

const ofSupplier = async (trx: Transaction<Database>, productId: string): Promise<number> => {
  const last = await trx
    .selectFrom("purchase_order")
    .innerJoin("product", "product.supplier_id", "purchase_order.supplier_id")
    .select("purchase_order.discount_e2")
    .where("product.id", "=", productId)
    .where("purchase_order.status", "in", ["sent", "partial", "received"])
    .orderBy("purchase_order.sent_day", "desc")
    .orderBy("purchase_order.created_at", "desc")
    .limit(1)
    .executeTakeFirst();
  return (last?.discount_e2 ?? 0) / 100;
};

export const usualDiscount = async (
  trx: Transaction<Database>,
  { id, lastOrderDiscount }: SellProduct,
): Promise<number> => lastOrderDiscount || (await ofSupplier(trx, id));

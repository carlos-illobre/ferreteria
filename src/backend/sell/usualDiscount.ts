// RF-PR-08, RF-PR-14: the discount, in %, a product's supplier usually gives: the one of the last order of the product or,
// without one, of the last order sent to its supplier, which Vender offers; 0 when there is none. at: when it was sold:
// an order sent later is not the one that was offered.
import type { Transaction } from "kysely";
import { sentBy } from "@backend/app/lastOrderDiscounts";
import type { SellProduct } from "@backend/app/sellProducts";
import type { Database } from "@backend/db/schema";

const ofSupplier = async (trx: Transaction<Database>, productId: string, at: Date): Promise<number> => {
  const last = await trx
    .selectFrom("purchase_order as purchase")
    .innerJoin("product", "product.supplier_id", "purchase.supplier_id")
    .select("purchase.discount_e2")
    .where("product.id", "=", productId)
    .where("purchase.status", "in", ["sent", "partial", "received"])
    .where(sentBy(at))
    .orderBy("purchase.sent_day", "desc")
    .orderBy("purchase.created_at", "desc")
    .limit(1)
    .executeTakeFirst();
  return (last?.discount_e2 ?? 0) / 100;
};

export const usualDiscount = async (
  trx: Transaction<Database>,
  { id, lastOrderDiscount }: Pick<SellProduct, "id" | "lastOrderDiscount">,
  at: Date,
): Promise<number> => lastOrderDiscount || (await ofSupplier(trx, id, at));

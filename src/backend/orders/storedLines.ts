// CU-12, RF-CO-05: an order's lines as they are stored, in their order, to be written again with the prices of today.
import type { Transaction } from "kysely";
import { storedLineChain } from "@backend/app/storedChain";
import type { Database } from "@backend/db/schema";
import type { LinesToPrice } from "./pricedLines";

export const storedLines = async (
  trx: Transaction<Database>,
  orderId: string,
): Promise<LinesToPrice["lines"]> => {
  const lines = await trx
    .selectFrom("purchase_order_line")
    .select(["product_id", "quantity_milli", "discount_e2", "discount_chain"])
    .where("order_id", "=", orderId)
    .orderBy("position")
    .execute();
  return lines.map((line) => ({
    productId: line.product_id,
    quantityMilli: line.quantity_milli,
    discounts: storedLineChain(line),
  }));
};

// RF-PR-14: the supplier's discount the device sent with a line, against the usual one. The cost the sale is watched with
// (RF-AN-03) is never less than the usual discount's, and the one stored with it is always that one, at
// the list of the day it was sold.
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { manualPriceDeviation } from "@shared/sell/manualPriceDeviation";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { listPriceAt } from "./listPriceAt";
import type { PricedLine } from "./pricedLines";
import { usualDiscount } from "./usualDiscount";

export interface DiscountCheck {
  cost: number;
  // What the line stores: the cost and the supplier's discount it has, the server's own when none came.
  stored: { cost: number; discount: number };
  // null: the usual one, or near it.
  far: { discount: number; usual: number } | null;
}

// at: when it was sold. threshold: the one of RF-PR-10, in %.
export const discountCheck = async (
  trx: Transaction<Database>,
  { line, product, cost }: PricedLine,
  { at, threshold }: { at: Date; threshold: number },
): Promise<DiscountCheck> => {
  const discount = line.supplierDiscount;
  const usual = discount === null ? (product.lastOrderDiscount ?? 0) : await usualDiscount(trx, product);
  const usualCost = priceFromCost(product, null, usual).withVat;
  const then = { ...product, listPrice: await listPriceAt(trx, product, at) };
  const isFar = manualPriceDeviation(cost, usualCost, threshold) !== 0;
  return {
    cost: Math.max(cost, usualCost),
    stored: { cost: priceFromCost(then, null, usual).withVat, discount: usual },
    far: discount !== null && isFar ? { discount, usual } : null,
  };
};

// RF-PR-14: the supplier's discount the device sent with a line, against the usual one. The cost the sale is watched with
// (RF-AN-03) is never less than the usual discount's, and the one stored with it is always that one.
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { manualPriceDeviation } from "@shared/sell/manualPriceDeviation";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { PricedLine } from "./pricedLines";
import { usualDiscount } from "./usualDiscount";

export interface DiscountCheck {
  cost: number;
  // What the line stores: the cost and the discount it has; null when none came.
  stored: { cost: number; discount: number | null };
  // null: the usual one, or near it.
  far: { discount: number; usual: number } | null;
}

// threshold: the one of RF-PR-10, in %.
export const discountCheck = async (
  trx: Transaction<Database>,
  { line, product, cost }: PricedLine,
  threshold: number,
): Promise<DiscountCheck> => {
  const discount = line.supplierDiscount;
  // The server put its own.
  if (discount === null) return { cost, stored: { cost, discount }, far: null };
  const usual = await usualDiscount(trx, product);
  const usualCost = priceFromCost(product, null, usual).withVat;
  const isFar = manualPriceDeviation(cost, usualCost, threshold) !== 0;
  return {
    cost: Math.max(cost, usualCost),
    stored: { cost: usualCost, discount: usual },
    far: isFar ? { discount, usual } : null,
  };
};

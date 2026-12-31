// RF-PR-14: the supplier's discount the device sent with a line, against the usual one. The cost the sale is watched with
// (RF-AN-03) is never less than the usual discount's, and the one stored with it is always that one, both
// at the list and with the orders of the day it was sold.
import type { Transaction } from "kysely";
import { listAt } from "@backend/app/listAt";
import type { Database } from "@backend/db/schema";
import { manualPriceDeviation } from "@shared/sell/manualPriceDeviation";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { PricedLine } from "./pricedLines";
import { usualDiscount } from "./usualDiscount";

export interface DiscountCheck {
  cost: number;
  // The price from that day's cost at the line's markup, to compare a manual price with (RF-PR-10).
  suggested: number | null;
  // What the line stores: the cost and the supplier's discount it has, the server's own when none came.
  stored: { cost: number; discount: number };
  // null: the usual one, or near it.
  far: { discount: number; usual: number } | null;
}

// at: when it was sold. threshold: the one of RF-PR-10, in %.
export const discountCheck = async (
  trx: Transaction<Database>,
  { line, product }: PricedLine,
  { at, threshold }: { at: Date; threshold: number },
): Promise<DiscountCheck> => {
  const discount = line.supplierDiscount;
  const then = { ...product, ...(await listAt(trx, product, at)) };
  const usual = discount === null ? (then.lastOrderDiscount ?? 0) : await usualDiscount(trx, then, at);
  const { withVat: cost, unitPrice: suggested } = priceFromCost(then, line.markup, discount);
  const usualCost = priceFromCost(then, null, usual).withVat;
  const isFar = manualPriceDeviation(cost, usualCost, threshold) !== 0;
  return {
    cost: Math.max(cost, usualCost),
    suggested,
    stored: { cost: usualCost, discount: usual },
    far: discount !== null && isFar ? { discount, usual } : null,
  };
};

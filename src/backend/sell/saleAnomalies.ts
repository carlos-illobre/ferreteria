// CU-09 «Anomalías que genera», RF-AN-01: a price by hand far from the suggested one (RF-PR-10), a price that
// changed while charging (RF-PR-13), a supplier's discount far from the usual one (RF-PR-14) and a sale below cost or for
// nothing (RF-AN-03), one per line. They never stop the sale.
import type { Transaction } from "kysely";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { Database } from "@backend/db/schema";
import { manualPriceDeviation } from "@shared/sell/manualPriceDeviation";
import { discountCheck } from "./discountCheck";
import { isBelowCost } from "./isBelowCost";
import type { PricedLine } from "./pricedLines";
import type { SellParams } from "./sellParams";

export interface SaleLineFacts {
  lineId: string;
  priced: PricedLine;
  // What the whole sale was charged.
  total: number;
}

export interface SaleOrigin {
  saleId: string;
  userId: string;
  now: Date;
  params: SellParams;
}

// RF-PR-10: the suggested price and how far the manual one is from it; null when it is not far enough.
const manualOf = ({ line, suggested }: PricedLine, threshold: number) => {
  if (line.manualPrice === null || suggested === null) return null;
  const deviation = manualPriceDeviation(line.manualPrice, suggested, threshold);
  return deviation === 0 ? null : { suggested, deviation };
};

const commonOf = ({ lineId, priced }: SaleLineFacts, { saleId, userId, now }: SaleOrigin) => ({
  ...{ key: lineId, subject: priced.product.name, originId: saleId, userId, now },
});

const costAnomalies = async (
  trx: Transaction<Database>,
  facts: SaleLineFacts,
  origin: SaleOrigin,
): Promise<void> => {
  const { priced, total } = facts;
  const { manualPriceThreshold, belowCost } = origin.params;
  const common = commonOf(facts, origin);
  const productId = priced.product.id;
  const { cost, far } = await discountCheck(trx, priced, manualPriceThreshold);
  if (far) await openAnomaly(trx, { ...common, type: "supplierDiscount", data: { productId, ...far } });
  // A sale of $ 0 is told whatever the threshold: nothing was charged for the line.
  const unitPrice = total === 0 ? 0 : priced.unitPrice;
  if (total === 0 || isBelowCost(unitPrice, cost, belowCost))
    await openAnomaly(trx, { ...common, type: "belowCost", data: { productId, unitPrice, cost } });
};

export const saleAnomalies = async (
  trx: Transaction<Database>,
  facts: SaleLineFacts,
  origin: SaleOrigin,
): Promise<void> => {
  const { priced } = facts;
  const { product, unitPrice } = priced;
  const common = commonOf(facts, origin);
  const manual = manualOf(priced, origin.params.manualPriceThreshold);
  if (manual)
    await openAnomaly(trx, {
      ...common,
      type: "manualPrice",
      data: { productId: product.id, manualPrice: unitPrice, ...manual },
    });
  if (priced.newPrice !== null)
    await openAnomaly(trx, {
      ...common,
      type: "priceChangedAtCharge",
      data: { productId: product.id, chargedPrice: unitPrice, newPrice: priced.newPrice },
    });
  await costAnomalies(trx, facts, origin);
};

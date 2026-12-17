// CU-09 «Anomalías que genera», RF-AN-01: a price by hand far from the suggested one (RF-PR-10), a price that
// changed while charging (RF-PR-13) and a sale below cost (RF-AN-03), one per line. They never stop the sale.
import type { Transaction } from "kysely";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { Database } from "@backend/db/schema";
import { manualPriceDeviation } from "@shared/sell/manualPriceDeviation";
import { isBelowCost } from "./isBelowCost";
import type { PricedLine } from "./pricedLines";
import type { SellParams } from "./sellParams";

export interface SaleLineFacts {
  lineId: string;
  priced: PricedLine;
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

export const saleAnomalies = async (
  trx: Transaction<Database>,
  { lineId, priced }: SaleLineFacts,
  origin: SaleOrigin,
): Promise<void> => {
  const { saleId, userId, now, params } = origin;
  const { product, unitPrice, cost } = priced;
  const common = { key: lineId, subject: product.name, originId: saleId, userId, now };
  const manual = manualOf(priced, params.manualPriceThreshold);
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
  if (isBelowCost(unitPrice, cost, params.belowCost))
    await openAnomaly(trx, {
      ...common,
      type: "belowCost",
      data: { productId: product.id, unitPrice, cost },
    });
};

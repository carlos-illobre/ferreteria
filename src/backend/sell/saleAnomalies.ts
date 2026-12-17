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

const deviationOf = ({ line, suggested }: PricedLine, threshold: number): number =>
  line.manualPrice === null || suggested === null
    ? 0
    : manualPriceDeviation(line.manualPrice, suggested, threshold);

export const saleAnomalies = async (
  trx: Transaction<Database>,
  { lineId, priced }: SaleLineFacts,
  origin: SaleOrigin,
): Promise<void> => {
  const { saleId, userId, now, params } = origin;
  const { product, unitPrice, cost, suggested } = priced;
  const common = { key: lineId, subject: product.name, originId: saleId, userId, now };
  const deviation = deviationOf(priced, params.manualPriceThreshold);
  if (deviation !== 0)
    await openAnomaly(trx, {
      ...common,
      type: "manualPrice",
      data: { productId: product.id, manualPrice: unitPrice, suggested, deviation },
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

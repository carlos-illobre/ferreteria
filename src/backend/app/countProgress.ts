// RF-IN-10, RF-IN-03: the progress of the inventory, as Inventario shows it and Reportes too (CU-16, RF-RE-02): the share of the sales of the last days whose product is
// counted (the best sellers weigh more, RF-IN-13), how many products are counted and their stock at the current
// replacement cost (the base of the price: list minus the last order's discount, RF-PR-08).
import type { CatalogRow } from "@shared/catalog/types";
import type { CountProgress } from "@shared/count/types";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { ProductSales } from "./countSales";

// A counted row always has its stock; one below zero is worth nothing.
const valueOf = (rows: CatalogRow[]): number =>
  rows.reduce(
    (value, row) => value + Math.max(Number(row.stock), 0) * priceFromCost(row, null, null).base,
    0,
  );

const percentOf = (sales: Map<string, ProductSales>, counted: Set<string>): number => {
  let all = 0;
  let done = 0;
  for (const [productId, { sales: count }] of sales) {
    all += count;
    if (counted.has(productId)) done += count;
  }
  return all === 0 ? 0 : Math.round((done / all) * 100);
};

export const countProgress = (
  days: number,
  rows: CatalogRow[],
  sales: Map<string, ProductSales>,
): CountProgress => {
  const counted = rows.filter((row) => row.isCounted);
  return {
    days,
    percent: percentOf(sales, new Set(counted.map(({ id }) => id))),
    counted: counted.length,
    value: Math.round(valueOf(counted)),
  };
};

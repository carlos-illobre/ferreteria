// RF-SC-06 (CU-25): what this device sold and the server does not know yet, taken from the stock on its screens (-1: put back),
// only in the page's memory: the server's rows come with the real one as soon as it records them. Each line, in the unit it was sold in, which may not be
// the product's any more (RF-VE-18).
import { productUnits } from "@shared/sell/productUnits";
import type { SoldBy } from "@shared/sell/types";
import { deviceRows } from "./deviceCatalog";

export type LineSold = { productId: string; quantity: number } & SoldBy;

export const soldHere = (lines: LineSold[], times: 1 | -1): void => {
  const sold = new Map<string, LineSold[]>();
  for (const line of lines) sold.set(line.productId, [...(sold.get(line.productId) ?? []), line]);
  deviceRows.value = deviceRows.value.map((row) => {
    const own = sold.get(row.id);
    if (!own || row.stock === null) return row;
    const taken = own.reduce((sum, line) => sum + line.quantity * productUnits(line, row), 0);
    return { ...row, stock: Math.round((row.stock - taken * times) * 1000) / 1000 };
  });
};

// RF-SC-06 (CU-25): what this device sold and the server does not know yet, taken from the stock on its screens (-1: put back),
// only in the page's memory: the server's rows come with the real one as soon as it records them.
import { deviceRows } from "./deviceCatalog";

export const soldHere = (lines: { productId: string; quantity: number }[], times: 1 | -1): void => {
  const sold = new Map<string, number>();
  for (const { productId, quantity } of lines)
    sold.set(productId, (sold.get(productId) ?? 0) + quantity * times);
  deviceRows.value = deviceRows.value.map((row) => {
    const quantity = sold.get(row.id);
    return quantity === undefined || row.stock === null ? row : { ...row, stock: row.stock - quantity };
  });
};

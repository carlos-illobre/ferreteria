// RF-VE-18: the unit a quantity is said in: its own; written as the list says, the list's: units, unless it gives another.
import type { SaleUnit, SoldBy } from "./types";

export const soldUnitOf = (written: SoldBy, product: SoldBy): SaleUnit | null => {
  if (typeof written.content === "number") return written.unit ?? null;
  return typeof product.content === "number" ? null : (product.unit ?? null);
};

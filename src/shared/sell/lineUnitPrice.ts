// A sale line's unit price (CU-09, RF-PR-05, RF-PR-06).
import { priceFromCost } from "./priceFromCost";
import type { Product, SaleLine } from "./types";

// RF-PR-05, RF-PR-06: the exact unit price of a line (a manual price wins); null while it has no price.
export const lineUnitPrice = (line: SaleLine, product: Product): number | null =>
  line.manualPrice ?? priceFromCost(product, line.markup, line.supplierDiscount).unitPrice;

// CU-06
// The VAT of the list and the discount of the last order, as facts of a list.
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import type { Product } from "@shared/sell/types";

export const vatFacts = (product: Product): [string, string][] => [
  ["IVA", `${formatPercent(product.vatRate)}, ${product.listIncludesVat ? "incluido" : "no incluido"}`],
  ...(product.lastOrderDiscount === null
    ? []
    : [["Desc. último pedido", formatPercent(product.lastOrderDiscount)] as [string, string]]),
];

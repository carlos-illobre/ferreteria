// CU-12 RF-IN-07: how «Para pedir» names the products under their minimum.
import type { SuggestedProduct, SupplierSuggestions } from "@shared/orders/types";

// The ones already out of stock are named (up to `shown`); the rest, counted.
export const namedOf = ({ products }: SupplierSuggestions, shown: number): SuggestedProduct[] => {
  const out = products.filter(({ isOut }) => isOut);
  return (out.length ? out : products).slice(0, shown);
};

export const missingText = ({ missing, unit }: SuggestedProduct): string =>
  `faltan ${missing}${unit ? ` ${unit}` : ""}`;

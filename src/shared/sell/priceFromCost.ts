// A product's price from its list cost, discount, markup and VAT (RF-PR-01, RF-PR-03, RF-PR-08).
import type { Product } from "./types";

export interface PriceBreakdown {
  // The list price minus the discount: the base of the price (RF-PR-08).
  base: number;
  discount: number;
  withVat: number;
  // Base plus markup, before VAT; null without a markup.
  withMarkup: number | null;
  // The unit price, not rounded (RF-PR-01); null without a markup (RF-PR-03).
  unitPrice: number | null;
}

const lastDiscountOf = (product: Product): number => product.lastOrderDiscount ?? 0;

// RF-PR-01: list − discount, + markup, + VAT at the end when the list does not include it.
// A discount of null uses the one of the last order.
export const priceFromCost = (
  product: Product,
  markup: number | null,
  discount: number | null,
): PriceBreakdown => {
  const off = discount ?? lastDiscountOf(product);
  const base = product.listPrice * (1 - off / 100);
  const withVat = product.listIncludesVat ? base : base * (1 + product.vatRate / 100);
  return {
    base,
    discount: off,
    withVat,
    withMarkup: markup === null ? null : base * (1 + markup / 100),
    unitPrice: markup === null ? null : withVat * (1 + markup / 100),
  };
};

// A product's price from its list cost, discount, markup and VAT (RF-PR-01, RF-PR-03, RF-PR-08).
import type { PriceFacts } from "./types";

export interface PriceBreakdown<Price extends number | null = number | null> {
  // The list price minus the discount: the base of the price (RF-PR-08).
  base: number;
  discount: number;
  withVat: number;
  // Base plus markup, before VAT; null without a markup.
  withMarkup: Price;
  // The unit price, not rounded (RF-PR-01); null without a markup (RF-PR-03).
  unitPrice: Price;
}

// A price exists exactly when the markup does: a caller with a markup gets numbers, not nulls.
type PriceOf<Markup extends number | null> = Markup extends number ? number : null;

const lastDiscountOf = (product: PriceFacts): number => product.lastOrderDiscount ?? 0;

// RF-PR-01: list − discount, + markup, + VAT at the end when the list does not include it.
// A discount of null uses the one of the last order.
export const priceFromCost = <Markup extends number | null>(
  product: PriceFacts,
  markup: Markup,
  discount: number | null,
): PriceBreakdown<PriceOf<Markup>> => {
  const off = discount ?? lastDiscountOf(product);
  const base = product.listPrice * (1 - off / 100);
  const withVat = product.listIncludesVat ? base : base * (1 + product.vatRate / 100);
  // TypeScript cannot follow the null check into PriceOf: it is the same condition.
  const marked = (price: number): PriceOf<Markup> =>
    (markup === null ? null : price * (1 + markup / 100)) as PriceOf<Markup>;
  return { base, discount: off, withVat, withMarkup: marked(base), unitPrice: marked(withVat) };
};

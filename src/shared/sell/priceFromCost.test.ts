// Cases of a product's price from its list cost (RF-PR-01, RF-PR-03, RF-PR-08).
import { describe, expect, it } from "vitest";
import { priceFromCost } from "./priceFromCost";
import type { Product } from "./types";

const product = { listPrice: 1000, listIncludesVat: false, vatRate: 21, lastOrderDiscount: 10 } as Product;

describe("priceFromCost", () => {
  it("RF-PR-01: list − discount, + markup, + VAT at the end, without rounding", () => {
    expect(priceFromCost(product, 50, 20)).toEqual({
      base: 800,
      discount: 20,
      withVat: 968,
      withMarkup: 1200,
      unitPrice: 1452,
    });
  });

  it("RF-PR-08: without a discount of its own, the base takes the last order's", () => {
    expect(priceFromCost(product, 0, null)).toMatchObject({ base: 900, discount: 10 });
  });

  it("RF-PR-08: a product never ordered: the base is the list price", () => {
    const neverOrdered = { ...product, lastOrderDiscount: null };
    expect(priceFromCost(neverOrdered, 0, null)).toMatchObject({ base: 1000, discount: 0 });
  });

  it("RF-PR-01: a list that already includes VAT adds none", () => {
    const withVat = { ...product, listIncludesVat: true };
    expect(priceFromCost(withVat, 100, 0)).toMatchObject({ withVat: 1000, unitPrice: 2000 });
  });

  it("RF-PR-03: without a markup there is no price yet", () => {
    expect(priceFromCost(product, null, 0)).toMatchObject({ withMarkup: null, unitPrice: null });
  });
});

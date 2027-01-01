// Cases of the VAT inside a price (RF-PR-15).
import { describe, expect, it } from "vitest";
import { priceFromCost } from "./priceFromCost";
import type { PriceFacts } from "./types";
import { vatByRate, vatWithin } from "./vatWithin";

const facts = (patch: Partial<PriceFacts>): PriceFacts => ({
  ...{ id: "p", listPrice: 13.28, listIncludesVat: false, vatRate: 21, lastOrderDiscount: null },
  ...patch,
});

describe("vatWithin", () => {
  it("RF-PR-15: the owner's case: 10.000 at $ 64,2752 hold $ 111.552 of VAT", () => {
    const { unitPrice } = priceFromCost(facts({}), 300, null);
    expect(unitPrice * 10_000).toBeCloseTo(642_752, 6);
    expect(vatWithin(unitPrice * 10_000, 21)).toBeCloseTo(111_552, 6);
  });

  it.each([21, 10.5, 27, 0])(
    "RF-PR-15: at %f %%, what the formula adds at the end is what it says inside",
    (vatRate) => {
      const { unitPrice, withMarkup } = priceFromCost(facts({ vatRate }), 100, null);
      expect(vatWithin(unitPrice, vatRate)).toBeCloseTo(unitPrice - withMarkup, 9);
    },
  );

  it("RF-PR-15: a list that includes it: the same price less its VAT", () => {
    const { unitPrice } = priceFromCost(facts({ listPrice: 121, listIncludesVat: true }), 0, null);
    expect(vatWithin(unitPrice, 21)).toBeCloseTo(21, 9);
  });
});

describe("vatByRate", () => {
  it("RF-PR-15: several rates, each with its own sum, the highest first", () => {
    const found = vatByRate([
      { amount: 1105, rate: 10.5 },
      { amount: 1210, rate: 21 },
      { amount: 2420, rate: 21 },
    ]);
    expect(found.map(({ rate }) => rate)).toEqual([21, 10.5]);
    expect(found[0]?.vat).toBeCloseTo(630, 9);
    expect(found[1]?.vat).toBeCloseTo(105, 9);
  });

  it("RF-PR-15: nothing with a price, nothing to say", () => {
    expect(vatByRate([])).toEqual([]);
  });
});

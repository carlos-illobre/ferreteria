// Cases of today's unit price of a line on a customer's account (RF-CC-04).
import { describe, expect, it } from "vitest";
import type { Product } from "../sell/types";
import { accountLinePrice } from "./accountLinePrice";
import type { AccountLine } from "./types";

const product = { listPrice: 1000, listIncludesVat: true, vatRate: 21, lastOrderDiscount: 20 } as Product;
const line: AccountLine = {
  date: "01/12",
  productId: "p",
  quantity: 2,
  takenPrice: 900,
  markup: 50,
  manualPrice: null,
  discount: null,
  costRise: 0,
};

describe("accountLinePrice", () => {
  it.each([
    ["RF-CC-04: at today's list with the markup of the sale", line, 1200],
    [
      "RF-CC-04: a manual price plus what the cost rose since",
      { ...line, manualPrice: 1000, costRise: 15 },
      1150,
    ],
    [
      "RF-CC-04, RF-PR-08: the discount accepted in the sale stays, whatever was ordered later",
      { ...line, discount: 50 },
      750,
    ],
  ])("%s", (_, accountLine, expected) => {
    expect(accountLinePrice(accountLine, product)).toBeCloseTo(expected);
  });

  it("RF-CC-04: without an order of its own, the supplier's discount of the sale stays", () => {
    const unordered = { ...product, lastOrderDiscount: null };
    expect(accountLinePrice({ ...line, discount: 10 }, unordered)).toBeCloseTo(1350);
    expect(accountLinePrice(line, unordered)).toBeCloseTo(1500);
  });
});

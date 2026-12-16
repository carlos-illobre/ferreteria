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
  ])("%s", (_, accountLine, expected) => {
    expect(accountLinePrice(accountLine, product)).toBeCloseTo(expected);
  });
});

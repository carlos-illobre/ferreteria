// Cases of a sale line's unit price (RF-PR-05, RF-PR-06).
import { describe, expect, it } from "vitest";
import { lineUnitPrice } from "./lineUnitPrice";
import type { Product, SaleLine } from "./types";

const product = { listPrice: 1000, listIncludesVat: true, vatRate: 21, lastOrderDiscount: null } as Product;
const line: SaleLine = { productId: "p", quantity: 1, markup: 50, manualPrice: null, supplierDiscount: 10 };

describe("lineUnitPrice", () => {
  it.each([
    ["RF-PR-06: the exact price from the cost, not rounded", line, 1350],
    ["RF-PR-05: a manual price wins", { ...line, manualPrice: 1999.5 }, 1999.5],
    ["RF-PR-03: without a markup or a manual price, no price yet", { ...line, markup: null }, null],
  ])("%s", (_, saleLine, expected) => {
    expect(lineUnitPrice(saleLine, product)).toBe(expected);
  });
});

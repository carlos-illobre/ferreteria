// Cases of what each purchase on a customer's account owes today, and the total (RF-CC-02, RF-CC-04,
// RF-CC-05).
import { describe, expect, it } from "vitest";
import type { Product } from "../sell/types";
import { accountDebt } from "./accountDebt";
import { accountPurchases } from "./accountPurchases";
import type { AccountLine, CustomerAccount } from "./types";

const product = {
  id: "p",
  listPrice: 100,
  listIncludesVat: true,
  vatRate: 21,
  lastOrderDiscount: null,
} as Product;
const line = (date: string, quantity: number): AccountLine => ({
  date,
  productId: "p",
  quantity,
  takenPrice: 100,
  markup: 50,
  manualPrice: null,
  discount: null,
  costRise: 0,
});
// Oldest last, as the account stores them.
const account = (paidInPart: Record<string, number> = {}): CustomerAccount =>
  ({ lines: [line("05/12", 1), line("01/12", 2), line("01/12", 1)], paidInPart }) as CustomerAccount;

describe("accountPurchases", () => {
  it("RF-CC-02, RF-CC-04: the lines of one day are one purchase, at today's price, oldest first", () => {
    expect(accountPurchases(account(), [product])).toEqual([
      { date: "01/12", debt: 450 },
      { date: "05/12", debt: 150 },
    ]);
  });

  it("RF-CC-05: a purchase paid in part owes the rest", () => {
    expect(accountPurchases(account({ "01/12": 200 }), [product])[0]).toEqual({ date: "01/12", debt: 250 });
  });
});

describe("accountDebt", () => {
  it("RF-CC-04: all the customer owes today, to the peso", () => {
    expect(accountDebt(account({ "05/12": 50 }), [product])).toBe(550);
  });
});

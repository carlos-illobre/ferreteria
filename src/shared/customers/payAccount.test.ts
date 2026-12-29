// Cases of a payment to a customer's account (RF-CC-03, RF-CC-05).
import { describe, expect, it } from "vitest";
import type { Product } from "../sell/types";
import { payAccount, type AccountPay } from "./payAccount";
import type { AccountLine, CustomerAccount } from "./types";

const product = {
  id: "p",
  listPrice: 100,
  listIncludesVat: true,
  vatRate: 21,
  lastOrderDiscount: null,
} as Product;
const line = (date: string): AccountLine => ({
  date,
  productId: "p",
  quantity: 1,
  takenPrice: 100,
  markup: 0,
  manualPrice: null,
  discount: null,
  costRise: 0,
});
const earlier = {
  date: "20/11",
  amount: 50,
  method: "cash",
  covered: "Compra del 20/11 (en parte)",
} as const;
const account = (paidInPart: Record<string, number> = {}): CustomerAccount =>
  ({ lines: [line("05/12"), line("01/12")], payments: [earlier], paidInPart }) as unknown as CustomerAccount;
const pay = (amount: number): AccountPay => ({ amount, method: "mp", date: "2026-12-14" });

describe("payAccount", () => {
  it("RF-CC-03: a purchase paid in full leaves the account", () => {
    const paid = payAccount(account(), [product], pay(100));
    expect(paid.lines).toEqual([line("05/12")]);
    expect(paid.paidInPart).toEqual({});
    expect(paid.payments).toEqual([{ ...pay(100), covered: "Compra del 01/12" }, earlier]);
  });

  it("RF-CC-05: what is left pays the next one in part, which keeps what was paid", () => {
    const paid = payAccount(account(), [product], pay(130));
    expect(paid.lines).toEqual([line("05/12")]);
    expect(paid.paidInPart).toEqual({ "05/12": 30 });
    expect(paid.payments[0]?.covered).toBe("Compras del 01/12, 05/12 (en parte)");
  });

  it("RF-CC-05: a second partial payment adds to what was already paid", () => {
    const paid = payAccount(account({ "01/12": 40 }), [product], pay(20));
    expect(paid.lines).toHaveLength(2);
    expect(paid.paidInPart).toEqual({ "01/12": 60 });
    expect(paid.payments[0]?.covered).toBe("Compra del 01/12 (en parte)");
  });

  it("RF-CC-05: paying the rest of a purchase paid in part clears it", () => {
    const paid = payAccount(account({ "01/12": 40 }), [product], pay(60));
    expect(paid.lines).toEqual([line("05/12")]);
    expect(paid.paidInPart).toEqual({});
  });
});

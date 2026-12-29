// Cases of what the cash register should hold (CU-10, RF-VE-09, RF-VE-12, RF-VE-13).
import { describe, expect, it } from "vitest";
import type { PaymentMethodId } from "../sell/types";
import {
  expectedTotal,
  expectedWith,
  isDigital,
  soldDigital,
  soldTotal,
  soldWith,
  takenWith,
} from "./cashTotals";
import { countedMethods, type CashMoves, type DaySale } from "./types";

const sale = (total: number, paymentMethod: PaymentMethodId, voidNote: string | null = null): DaySale =>
  ({ total, returned: 0, inCash: voidNote ? 0 : total, paymentMethod, voidNote }) as DaySale;
const sales = [
  sale(1000, "cash"),
  sale(500, "cash", "Anulada a las 16:20. Motivo: error"),
  sale(300, "mp"),
  sale(200, "credit"),
  sale(400, "account"),
];

const day = { sales, moves: { paid: [], givenBack: [] } };

describe("cashTotals", () => {
  it("RF-VE-08: a voided sale counts for nothing", () => {
    expect(soldTotal(sales)).toBe(1900);
    expect(soldWith(sales, "cash")).toBe(1000);
  });

  it("RF-VE-08: a sale with a return counts for what the customer kept", () => {
    expect(soldWith([{ ...sale(1000, "cash"), returned: 250 }], "cash")).toBe(750);
  });

  it("RF-VE-12: the digital methods add up together", () => {
    expect(soldDigital(sales)).toBe(500);
  });

  it.each([
    ["RF-VE-13: the cash also holds the opening change", "cash", 1150],
    ["RF-VE-09: another method holds what was charged with it", "mp", 300],
  ] as const)("%s", (_, method, expected) => {
    expect(expectedWith(day, method, 150)).toBe(expected);
  });

  it("RF-VE-09: what should be there: what was charged, not the account, plus the change", () => {
    expect(expectedTotal(day, 150)).toBe(1650);
  });

  it("RF-VE-09: what was paid of the accounts enters by its means, and what was given back leaves", () => {
    const moves: CashMoves = {
      paid: [{ paymentMethod: "cash", amount: 700 }],
      givenBack: [
        { paymentMethod: "cash", amount: 200 },
        { paymentMethod: "mp", amount: 1000 },
      ],
    };
    const moved = { sales, moves };
    // By Mercado Pago more left than entered: nobody can count less than nothing.
    expect([expectedWith(moved, "cash", 150), expectedWith(moved, "mp", 150)]).toEqual([1650, 0]);
    expect(expectedTotal(moved, 150)).toBe(1850);
  });

  it("RF-VE-09, RF-VE-08: voided on a later day, it is not sold any more, but its day keeps the money", () => {
    const voided = { ...sale(1000, "cash", "Anulada el 17/12"), inCash: 1000 };
    expect([soldWith([voided], "cash"), takenWith([voided], "cash")]).toEqual([0, 1000]);
  });

  it.each([
    ["RF-VE-12: Mercado Pago, transfer and cards are digital", "debit", true],
    ["RF-VE-12: cash is not", "cash", false],
    ["RF-VE-12: the customer account is not", "account", false],
  ] as const)("%s", (_, method, expected) => {
    expect(isDigital(method)).toBe(expected);
  });

  it("RF-VE-09: the close counts every method but the customer account, which is owed", () => {
    expect(countedMethods).toEqual(["cash", "mp", "transfer", "debit", "credit"]);
  });
});

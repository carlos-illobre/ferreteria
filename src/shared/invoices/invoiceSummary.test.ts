// Cases of a supplier invoice's state and the totals of Facturas (CU-15, RF-CO-04).
import { describe, expect, it } from "vitest";
import { invoiceState } from "./invoiceState";
import { invoiceSummary } from "./invoiceSummary";
import type { SupplierInvoice } from "./types";

const today = "2026-12-14";
const invoice = (supplier: string, total: number, dueDate: string): SupplierInvoice => ({
  id: `${supplier}${total}`,
  supplier,
  number: "A 0001-00000001",
  total,
  dueDate,
  paidDate: null,
  deliveryNote: null,
  receivedDate: null,
});
const paid = (each: SupplierInvoice, paidDate: string): SupplierInvoice => ({ ...each, paidDate });

describe("invoiceState", () => {
  it.each([
    {
      name: "RF-CO-04: with a payment day it is paid, even past due",
      each: paid(invoice("A", 1, "2026-12-01"), "2026-12-10"),
      state: "paid",
    },
    { name: "RF-CO-04: due today it is still open", each: invoice("A", 1, today), state: "open" },
    {
      name: "RF-CO-04: its due day passed without payment: overdue",
      each: invoice("A", 1, "2026-12-13"),
      state: "late",
    },
  ])("$name", ({ each, state }) => {
    expect(invoiceState(each, today)).toBe(state);
  });
});

describe("invoiceSummary", () => {
  it("RF-CO-04: to pay, overdue, paid this month and owed to each supplier", () => {
    const invoices = [
      invoice("Bulit", 100, "2026-12-10"),
      invoice("Tersuave", 50, "2026-12-20"),
      invoice("Bulit", 30, "2026-12-30"),
      paid(invoice("Bulit", 70, "2026-12-01"), "2026-12-02"),
      paid(invoice("Tersuave", 90, "2026-11-01"), "2026-11-28"),
    ];
    expect(invoiceSummary(invoices, today)).toEqual({
      toPay: 180,
      late: 100,
      lateCount: 1,
      paidThisMonth: 70,
      owed: [
        { supplier: "Bulit", count: 2, total: 130 },
        { supplier: "Tersuave", count: 1, total: 50 },
      ],
    });
  });
});

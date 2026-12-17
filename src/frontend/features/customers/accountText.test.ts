// Cases of what Cliente writes of an account (CU-14, RF-CC-01, RF-CC-02, RF-CC-03, RF-VE-03).
import { describe, expect, it } from "vitest";
import type { CustomerAccount } from "@shared/customers/types";
import { customerAccounts } from "./mocks/customerAccounts";
import {
  debtNote,
  fieldsOf,
  invoiceText,
  lastPaymentAmount,
  lastPaymentText,
  quantityText,
  takenTotal,
} from "./accountText";

const [losAlamos, ruiz] = customerAccounts as [CustomerAccount, CustomerAccount];
const withCustomer = (change: Partial<CustomerAccount["customer"]>): CustomerAccount => ({
  ...losAlamos,
  customer: { ...losAlamos.customer, ...change },
});

describe("accountText", () => {
  it("RF-CC-02: a quantity in its unit, or in units", () => {
    const line = ruiz.lines[1];
    expect(line && [quantityText(line, { unit: "m" }), quantityText(line, { unit: null })]).toEqual([
      "32,5 m",
      "32,5 un.",
    ]);
  });

  it("RF-CC-02: how many products of how many purchases, the oldest; or that nothing is owed", () => {
    expect(debtNote(ruiz, [{ date: "28/11" }, { date: "12/12" }])).toBe(
      "2 productos de 2 compras · la más vieja del 28/11",
    );
    expect(debtNote({ ...ruiz, lines: [] }, [])).toBe("No debe nada");
  });

  it.each([
    ["A with its CUIT", { invoiceType: "A", cuit: "30-12345678-9" }, "Factura A · CUIT 30-12345678-9"],
    ["A without a CUIT", { invoiceType: "A", cuit: null }, "Factura A"],
    ["B", { invoiceType: "B", cuit: null }, "Factura B · Consumidor final"],
  ] as const)("RF-VE-03: the invoice, %s", (_, change, text) => {
    expect(invoiceText(withCustomer(change))).toBe(text);
  });

  it("RF-CC-04: what the lines cost the day they were taken", () => {
    expect(takenTotal(ruiz)).toBe(8 * 3090 + 32.5 * 2910);
  });

  it("RF-CC-03: the last payment, or that there was none", () => {
    expect([lastPaymentText(losAlamos), lastPaymentAmount(losAlamos)]).toEqual([
      "28/11 · Transferencia",
      "$ 150.000",
    ]);
    expect([lastPaymentText(ruiz), lastPaymentAmount(ruiz)]).toEqual(["Todavía no pagó", "—"]);
  });

  it("RF-CC-01: the fields the form edits", () => {
    expect(fieldsOf(losAlamos.customer)).toEqual({
      name: "Constructora Los Álamos",
      description: "Obras en el barrio; paga a fin de mes",
      logoUrl: null,
      invoiceType: "A",
      cuit: "30-12345678-9",
      canUseAccount: true,
    });
  });
});

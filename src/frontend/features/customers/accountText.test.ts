// Cases of what Cliente writes of an account (CU-14, RF-CC-01, RF-CC-02, RF-CC-03, RF-VE-03).
import { describe, expect, it } from "vitest";
import type { AccountLine, AccountProduct, CustomerAccount } from "@shared/customers/types";
import { customerAccounts } from "@domain/mocks/customerAccounts";
import {
  debtNote,
  fieldsOf,
  invoiceText,
  lastPaymentAmount,
  lastPaymentText,
  quantityText,
  riseText,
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

  it("RF-VE-18: in the unit it was taken in, whatever the product is sold by now", () => {
    const [line] = ruiz.lines as [AccountLine];
    const inKilos = { unit: "kg" as const, content: 25 };
    expect(quantityText({ ...line, quantity: 2 }, inKilos)).toBe("2 un.");
    expect(quantityText({ ...line, quantity: 2, ...inKilos }, { unit: null })).toBe("2 kg");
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

  it.each([
    ["the list rose", 10, "Subió $ 1.200 por la lista nueva"],
    ["the list fell", -10, "Bajó $ 1.200 por la lista nueva"],
    ["the same list", 0, "El precio no cambió"],
    ["less than a peso", 0.001, "El precio no cambió"],
  ])("RF-CC-04, RF-CC-05: %s since it was taken, whatever was paid", (_, costRise, text) => {
    const line = { ...(ruiz.lines[0] as AccountLine), quantity: 1, takenPrice: 12_000, manualPrice: 12_000 };
    const product = { id: line.productId, listPrice: 1000 } as AccountProduct;
    const account = { ...ruiz, lines: [{ ...line, costRise }], paidInPart: { [line.date]: 5000 } };
    expect(riseText(account, [product]).replaceAll("\u00a0", " ")).toBe(text);
  });

  it("RF-CC-04: with nothing owed there is no change to say", () => {
    expect(riseText({ ...ruiz, lines: [] }, [])).toBe("—");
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

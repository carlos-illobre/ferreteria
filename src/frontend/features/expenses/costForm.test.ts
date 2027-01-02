// The «Anotar un costo fijo» form (CU-15, RF-RE-03; RF-GE-07, ADR-0024 §1): what a receipt fills, when it can be
// saved, what is saved and whether the user corrected what was read; and each cost's icon.
import { describe, expect, it } from "vitest";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { blankCostForm, costProblems, costOfForm, filledForm, type ReceiptData } from "./costForm";
import { costRows } from "./costRows";

const today = "2026-12-11";
const categories = ["Alquiler", "Servicios", "Impuestos", "Otros"];
const receipt: ReceiptData = {
  name: "Gas · factura de noviembre",
  category: "Servicios",
  amount: 24600,
  paidOn: "2026-12-10",
  receiptName: "gas.jpg",
  readingId: "r1",
};
const typed = { ...blankCostForm(today), category: "Otros", name: "Gas", amount: 100 };

describe("filling the form with a receipt", () => {
  it("RF-RE-03: what was read replaces what is there", () => {
    expect(filledForm(typed, receipt, { categories })).toEqual({
      ...{ category: "Servicios", name: "Gas · factura de noviembre", paidOn: "2026-12-10", amount: 24600 },
      ...{ isRecurring: false, receiptName: "gas.jpg" },
    });
  });

  it("RF-GE-09: but what the person typed since the photo", () => {
    expect(filledForm(typed, receipt, { categories, kept: ["amount", "category"] })).toMatchObject({
      ...{ category: "Otros", name: "Gas · factura de noviembre", paidOn: "2026-12-10", amount: 100 },
    });
  });

  it("ADR-0034: what was not read, and a category not of Administración's, keep what is there", () => {
    const unread = { ...receipt, name: null, category: "Viajes", amount: null, paidOn: null };
    expect(filledForm(typed, unread, { categories })).toEqual({ ...typed, receiptName: "gas.jpg" });
    expect(filledForm(typed, { ...unread, category: null }, { categories }).category).toBe("Otros");
  });
});

describe("saving", () => {
  it.each([
    ["RF-RE-03: with what it was and an amount it can be saved", typed, null],
    ["RF-RE-03: not without what it was", { ...typed, name: " " }, "Falta «Qué fue»."],
    ["RF-RE-03: not without an amount", { ...typed, amount: null }, "Falta el monto."],
  ])("%s", (_, form, said) => {
    expect(besideButton(costProblems(form))).toBe(said);
  });

  it("RF-GE-07: as read, with its reading, not corrected; the name without spaces around", () => {
    const filled = filledForm(blankCostForm(today), receipt, { categories });
    expect(costOfForm({ ...filled, name: ` ${filled.name} ` }, { data: receipt, filled })).toMatchObject({
      name: "Gas · factura de noviembre",
      reading: { readingId: "r1", isCorrected: false },
    });
  });

  it("ADR-0024: a field changed after reading counts as corrected", () => {
    const filled = filledForm(blankCostForm(today), receipt, { categories });
    const cost = costOfForm({ ...filled, amount: 25000 }, { data: receipt, filled });
    expect(cost.reading?.isCorrected).toBe(true);
  });

  it("RF-RE-03: typed by hand there is no reading; an empty amount is 0", () => {
    expect(costOfForm(blankCostForm(today), null)).toMatchObject({ amount: 0, reading: null });
    const filled = filledForm(typed, { ...receipt, readingId: null }, { categories });
    expect(costOfForm(filled, { data: { ...receipt, readingId: null }, filled }).reading).toBeNull();
  });
});

describe("each cost's icon", () => {
  it("RF-RE-03: a tax, the building; any other cost, the bolt", () => {
    const tax = { id: "c1", category: "Impuestos", name: "Tasa", paidOn: today, amount: 1 };
    const rows = costRows({
      ...{ categories, today, monthName: "diciembre", spend: "ok" },
      costs: [{ ...tax, isRecurring: false, receiptName: null }],
      recurring: [{ id: "r1", category: "Servicios", name: "Agua", amount: 2 }],
    });
    expect([rows.costs[0]?.icon, rows.recurring[0]?.icon]).toEqual(["landmark", "zap"]);
  });
});

// GET /api/reports/reports, the week, the month and the year (CU-16, RF-RE-01, RF-RE-02, RF-RE-03, RF-RE-05): their
// bars and their edges in Argentina's days, the fixed costs paid by category, purchases with VAT, payments to
// suppliers and collections.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { withPeriods } from "./periodsFixtures";

describe("the week, the month and the year", () => {
  it("RF-RE-01: the week from Monday at 00:00; Sunday 23:30 is the week before", async () => {
    const { week } = (await (await withPeriods()).screen()).periods;
    expect(week).toMatchObject({
      range: "Del 14/12 al 20/12",
      stretchName: "Por día",
      current: 2,
      sales: 2000,
    });
    expect(week.stretches.map(({ label, amount }) => `${label} ${amount}`)).toEqual([
      ...["Lun 2000", "Mar 0", "Mié 0", "Jue 0", "Vie 0", "Sáb 0", "Dom 0"],
    ]);
    expect(week).toMatchObject({
      purchases: 0,
      paidToSuppliers: 0,
      collectedFromCustomers: 30_000,
      fixedCosts: 10_000,
    });
    expect(week.changes).toMatchObject({
      sales: "Sin ventas la semana anterior",
      fixedCosts: "Sin costos fijos la semana anterior",
    });
  });

  it("RF-RE-03: the month's fixed costs paid, by Administración's order; RF-RE-02: purchases with VAT, payments, collections", async () => {
    const { month } = (await (await withPeriods()).screen()).periods;
    expect(month).toMatchObject({ range: "Diciembre", current: 15, sales: 3000, fixedCosts: 860_100 });
    expect(month.stretches).toHaveLength(31);
    expect(month.stretches.slice(12, 14)).toEqual([
      { label: "13", amount: 1000 },
      { label: "14", amount: 2000 },
    ]);
    expect(month.fixedCostsByCategory).toEqual([
      ...[
        { category: "Alquiler", amount: 850_000 },
        { category: "Servicios", amount: 10_000 },
      ],
      { category: "Viejo", amount: 100 },
    ]);
    expect(month).toMatchObject({
      purchases: 2420,
      paidToSuppliers: 100_000,
      collectedFromCustomers: 35_000,
    });
    expect(month.changes).toEqual({
      ...{ sales: "−25 % que noviembre a esta altura", profit: "−25 % que noviembre a esta altura" },
      ...{
        fixedCosts: "+171.920 % que noviembre a esta altura",
        result: "−57.340 % que noviembre a esta altura",
      },
    });
  });

  it("RF-PR-16 RF-RE-02: the general VAT rate changes today: what came in before keeps the one it had", async () => {
    const app = await withPeriods();
    await app.request("/api/admin/params", postJson({ values: { vat: 10.5 } }));
    const { periods } = await app.screen();
    expect([periods.month.purchases, periods.year.purchases]).toEqual([2420, 3025]);
  });

  it("RF-RE-01: the year by month from 1 January at 00:00; RF-RE-05: against last year up to today; RF-RE-04: nominal amounts", async () => {
    const { year } = (await (await withPeriods()).screen()).periods;
    expect(year).toMatchObject({ range: "2026", stretchName: "Por mes", current: 11, sales: 15_000 });
    expect(year.stretches.map(({ label, amount }) => `${label} ${amount}`)).toEqual([
      ...["Ene 8000", "Feb 0", "Mar 0", "Abr 0", "May 0", "Jun 0", "Jul 0", "Ago 0", "Sep 0", "Oct 0"],
      ...["Nov 4000", "Dic 3000"],
    ]);
    expect(year).toMatchObject({ purchases: 3025, paidToSuppliers: 107_000, collectedFromCustomers: 36_000 });
    expect(year.changes.sales).toBe("Sin ventas en 2025");
  });
});

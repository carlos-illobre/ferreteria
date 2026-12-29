// GET /api/reports/reports, what does not depend on the period (CU-16, RF-RE-02): what the customers owe today at
// today's prices (RF-CC-04, RF-CC-05), the unpaid supplier invoices, the open anomalies and the inventory's progress
// (RF-IN-10, RF-IN-03); and a business without anything yet.
import { describe, expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import type { ReportsData } from "@shared/reports/types";
import { addSale } from "./reportsFixtures";
import { withToday } from "./todayFixtures";

describe("today's numbers", () => {
  it("RF-CC-04 RF-CC-05: debts at today's price, less what was paid of each purchase; settled and voided sales aside", async () => {
    // c1: 2 × 1615.35 + (11 000 − 3000) + 500 + 0 → 11 731; c2: 1615.35 → 1615. The same as Clientes says.
    const app = await withToday();
    expect((await app.screen()).today).toMatchObject({ customersOwe: 13_346 });
    const debts = (await (await app.request("/api/customers/debts")).json()) as Record<string, number>;
    expect(debts).toEqual({ c1: 11_731, c2: 1615 });
  });

  it("RF-CC-04: a sale on account without lines owes nothing and stops nobody", async () => {
    const app = await withToday();
    const empty = { id: "empty", day: "2026-12-16", time: "10:00", total: 1, method: "account" as const };
    await addSale(app, { ...empty, customerId: "c1", lines: [] });
    expect((await app.screen()).today).toMatchObject({ customersOwe: 13_346 });
  });

  it("RF-RE-02: unpaid supplier invoices and the anomalies neither closed nor reviewed", async () => {
    expect((await (await withToday()).screen()).today).toMatchObject({
      owedToSuppliers: 50_000,
      openAnomalies: 1,
    });
  });

  it("RF-IN-10 RF-IN-03: the share of the last 30 days' sales already counted, the counted products and their value", async () => {
    // Sales by product since 17/11: cable 3, wrench 1, provisional 1 (counted); tape 3, the linked one 1 → 5 of 9.
    // Value: 7 × 2759.44 + 3 × 9420.1 + 12 × 3136.6 × 0.9 + 85.5 × 890; below zero and without a price, nothing.
    expect((await (await withToday()).screen()).today).toMatchObject({
      ...{ countedShare: 56, countedProducts: 6, countedValue: 157_547 },
    });
  });

  it("CU-16: a business without anything yet: every number at zero", async () => {
    const data = (await (await (await testApp()).request("/api/reports/reports")).json()) as ReportsData;
    expect(data.today).toEqual({
      ...{ customersOwe: 0, owedToSuppliers: 0, openAnomalies: 0 },
      ...{ countedShare: 0, countedProducts: 0, countedValue: 0 },
    });
    expect(data.periods.month).toMatchObject({
      sales: 0,
      salesCount: 0,
      profit: 0,
      purchases: 0,
      topSold: [],
    });
    expect(data.periods.month.changes).toEqual({
      ...{ sales: "Sin ventas en noviembre", profit: "Sin ganancia en noviembre" },
      ...{ fixedCosts: "Sin costos fijos este mes", result: "Sin resultado en noviembre" },
    });
  });
});

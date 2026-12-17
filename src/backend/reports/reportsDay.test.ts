// GET /api/reports/reports, the day (CU-16, RF-RE-01, RF-RE-02, RF-RE-05): the sales of today by hour, payment method
// and invoice, voided ones aside and returns taken off their sale; the profit from the cost each line was sold at
// (ADR-0039 §2); the best sellers; and the change against yesterday up to this time. Days are Argentina's.
import { describe, expect, it } from "vitest";
import { commonProducts } from "@backend/db/seed/commonProducts";
import { addReturn, addSale, ids, reportsApp, type ReportsApp } from "./reportsFixtures";

const nameOf = (id: string): string => commonProducts.find((product) => product.id === id)?.name ?? "";

// Wednesday 16/12 at 12:00; yesterday, a sale after 12:00 is not compared yet.
const withDay = async (): Promise<ReportsApp> => {
  const app = await reportsApp();
  const today = { day: "2026-12-16" };
  await addSale(app, {
    ...today,
    id: "s1",
    time: "09:15",
    total: 20_000,
    lines: [[ids.cable, 10, 2000, 1200]],
  });
  await addSale(app, {
    ...{ ...today, id: "s2", time: "11:40", total: 12_500, method: "mp", invoice: "A" },
    lines: [
      [ids.silicone, 2, 5000, 3000],
      [ids.cuttingDisc, 1, 2500, 1500],
    ],
  });
  await addSale(app, {
    ...today,
    id: "s3",
    time: null,
    total: 3000,
    method: "debit",
    lines: [[ids.tape, 1, 3000, 2000]],
  });
  await addSale(app, {
    ...today,
    id: "s4",
    time: "10:05",
    total: 9000,
    isVoided: true,
    lines: [[ids.wrench, 1, 9000, 5000]],
  });
  await addSale(app, {
    ...today,
    id: "s5",
    time: "11:50",
    total: 10_000,
    method: "transfer",
    lines: [[ids.cable, 5, 2000, 1200]],
  });
  await addReturn(app, { saleId: "s5", line: 0, quantity: 2, amount: 4000, day: "2026-12-16" });
  const yesterday = { day: "2026-12-15" };
  await addSale(app, {
    ...yesterday,
    id: "y1",
    time: "11:00",
    total: 10_000,
    lines: [[ids.cable, 5, 2000, 1200]],
  });
  await addSale(app, {
    ...yesterday,
    id: "y2",
    time: "15:00",
    total: 50_000,
    lines: [[ids.cable, 25, 2000, 1200]],
  });
  await addSale(app, { ...yesterday, id: "y3", time: null, total: 2000, lines: [[ids.tape, 1, 2000, 1500]] });
  return app;
};

describe("the day", () => {
  it("RF-RE-01 RF-RE-02: today's sales, profit, payments and invoices; RF-RE-05: against yesterday at this time", async () => {
    const { day } = (await (await withDay()).screen()).periods;
    expect(day).toMatchObject({
      ...{ range: "Hoy, miércoles 16/12", stretchName: "Por hora", current: 3 },
      ...{ sales: 41_500, salesCount: 4, profit: 16_400, fixedCosts: 0, fixedCostsByCategory: [] },
      changes: {
        sales: "+246 % que ayer a esta hora",
        profit: "+264 % que ayer a esta hora",
        fixedCosts: "Sin costos fijos hoy",
        result: "+264 % que ayer a esta hora",
      },
      ...{ invoiceA: 12_500, invoiceB: 29_000 },
    });
    expect(day.stretches).toEqual([
      { label: "9", amount: 20_000 },
      { label: "10", amount: 0 },
      { label: "11", amount: 18_500 },
      { label: "12", amount: 0 },
    ]);
    expect(day.payments.map(({ method, name, amount, count }) => [method, name, amount, count])).toEqual([
      ["cash", "Efectivo", 20_000, 1],
      ["mp", "Mercado Pago", 12_500, 1],
      ["transfer", "Transferencia", 6000, 1],
      ["debit", "Débito", 3000, 1],
      ["credit", "Crédito", 0, 0],
      ["account", "Cuenta corriente", 0, 0],
    ]);
  });

  it("RF-RE-02: the best sellers by the money they brought in, what came back aside", async () => {
    const { day } = (await (await withDay()).screen()).periods;
    expect(day.topSold).toEqual([
      { name: nameOf(ids.cable), amount: 26_000 },
      { name: nameOf(ids.silicone), amount: 10_000 },
      { name: nameOf(ids.tape), amount: 3000 },
      { name: nameOf(ids.cuttingDisc), amount: 2500 },
    ]);
  });
});

describe("the day's cut, in Argentina's time (ADR-0023 §5)", () => {
  it("RF-RE-01: at 23:30 it is still the 16th: a sale at 23:10 is in the 23 h bar", async () => {
    const app = await withDay();
    await addSale(app, {
      day: "2026-12-16",
      id: "late",
      time: "23:10",
      total: 1000,
      lines: [[ids.tape, 1, 1000, 500]],
    });
    app.setNow("2026-12-17T02:30:00.000Z");
    const { day } = (await app.screen()).periods;
    expect([day.sales, day.stretches.at(-1), day.current]).toEqual([
      42_500,
      { label: "23", amount: 1000 },
      14,
    ]);
    expect(day.changes.sales).toBe("−31 % que ayer a esta hora");
  });

  it("RF-RE-01: at 00:30 it is the 17th: the 16th is yesterday, whole up to this time", async () => {
    const app = await withDay();
    app.setNow("2026-12-17T03:30:00.000Z");
    const { day } = (await app.screen()).periods;
    expect(day).toMatchObject({ range: "Hoy, jueves 17/12", sales: 0, salesCount: 0, topSold: [] });
    expect(day.stretches).toEqual([{ label: "0", amount: 0 }]);
    expect(day.changes.sales).toBe("−100 % que ayer a esta hora");
  });
});

// The screen Ventas del día y caja and another day's sales, against the real server (CU-10, RF-VE-05, RF-VE-08,
// RF-VE-09, RF-VE-12, RF-VE-13; RF-GE-08).
import { describe, expect, it } from "vitest";
import { addCustomers, addSale, customerIds, ids, testSales } from "./salesFixtures";

describe("the screen (GET /api/sales/sales)", () => {
  it("CU-10: today, who uses it, the time now, the customers, the paper days, the steps and the AI spending", async () => {
    const app = await testSales();
    await addCustomers(app);
    const data = await app.screen();
    expect(data).toMatchObject({
      today: "2026-12-16",
      user: "user@example.com",
      now: "12:00",
      paperDays: 7,
      unitSteps: { m: 0.5, kg: 0.1, l: 0.5 },
      spend: "ok",
      day: { date: "2026-12-16", pastLabel: null, sales: [], opening: null, close: null },
    });
    expect(data.customers.map(({ name, canUseAccount }) => [name, canUseAccount])).toEqual([
      ["Constructora Los Álamos", false],
      ["Metalúrgica Sur", false],
      ["Plomería Ruiz", true],
    ]);
  });

  it("RF-VE-13: «Abrir la caja» proposes now and the change of the last opening (none: $ 0)", async () => {
    const app = await testSales();
    expect((await app.screen()).openingSample).toEqual({ time: "12:00", by: "user@example.com", change: 0 });
    await app.post("open", { day: "2026-12-14", time: "08:00", change: 20_000 });
    await app.post("open", { day: "2026-12-15", time: "08:00", change: 25_000 });
    expect((await app.screen()).openingSample.change).toBe(25_000);
  });
});

describe("the sales of a day (GET /api/sales/day)", () => {
  it("RF-VE-12: newest first, the paper ones last, each with what it took and its customer", async () => {
    const app = await testSales();
    await addCustomers(app);
    await addSale(app, {
      id: "s1",
      soldAt: "2026-12-16T12:20:00.000Z",
      total: 8000,
      lines: [[ids.silicone, 2, 4000]],
    });
    await addSale(app, {
      ...{ id: "s2", soldAt: "2026-12-16T14:05:00.000Z", total: 30_000, paymentMethod: "account" },
      ...{
        customerId: customerIds.account,
        lines: [
          [ids.cable, 25.5, 1000],
          [ids.wrench, 1, 4500],
        ],
      },
    });
    await addSale(app, { id: "s3", soldAt: null, total: 1000, lines: [[ids.wrench, 1, 1000]] });
    const { sales } = await app.day("2026-12-16");
    expect(sales).toEqual([
      {
        ...{ id: "s2", time: "11:05", summary: "Cable unipolar 2,5 mm² celeste · 25,5 m · y 1 más" },
        items: [
          { lineId: "s2-0", name: "Cable unipolar 2,5 mm² celeste", quantity: 25.5, unit: "m" },
          { lineId: "s2-1", name: 'Llave ajustable profesional 6" serie 700 Cr-V', quantity: 1, unit: null },
        ],
        ...{ total: 30_000, returned: 0, inCash: 0, paymentMethod: "account", invoiceType: "B" },
        ...{ customer: "Plomería Ruiz", voidNote: null, seller: null, loadedBy: null },
      },
      expect.objectContaining({
        id: "s1",
        time: "09:20",
        summary: "Silicona acética Fixnova A300 280 ml transparente · 2 un.",
      }),
      expect.objectContaining({ id: "s3", time: null, customer: null }),
    ]);
  });

  it("RF-VE-12: by hour, from the first to the last, with the busiest stretch", async () => {
    const app = await testSales();
    await addSale(app, {
      id: "s1",
      soldAt: "2026-12-16T12:20:00.000Z",
      total: 8000,
      lines: [[ids.silicone, 2, 4000]],
    });
    await addSale(app, {
      id: "s2",
      soldAt: "2026-12-16T14:05:00.000Z",
      total: 3000,
      lines: [[ids.tape, 1, 3000]],
    });
    expect(await app.day("2026-12-16")).toMatchObject({
      hours: [
        { hour: "9", amount: 8000 },
        { hour: "10", amount: 0 },
        { hour: "11", amount: 3000 },
      ],
      busiest: "9 a 12 h",
    });
  });

  it("RF-VE-12 RF-VE-09: a day before today is named, with its cash register and its close", async () => {
    const app = await testSales();
    await addSale(app, {
      id: "s1",
      day: "2026-12-10",
      soldAt: "2026-12-10T13:00:00.000Z",
      total: 500,
      lines: [[ids.tape, 1, 500]],
    });
    await app.post("open", { day: "2026-12-10", time: "08:30", change: 1000 });
    await app.post("close", { day: "2026-12-10", counted: [{ paymentMethod: "cash", amount: 1200 }] });
    expect(await app.day("2026-12-10")).toMatchObject({
      date: "2026-12-10",
      pastLabel: "Jueves 10/12",
      sales: [{ id: "s1", time: "10:00" }],
      opening: { time: "08:30", by: "user@example.com", change: 1000 },
      close: {
        time: "12:00",
        by: "user@example.com",
        differences: [{ paymentMethod: "cash", amount: -300 }],
      },
    });
  });

  it.each(["", "?date=ayer", "?date=2026-13-40"])(
    "RF-VE-12: without a valid day (%s), 400",
    async (query) => {
      const response = await (await testSales()).request(`/api/sales/day${query}`);
      expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
        400,
        "invalid_day",
      ]);
    },
  );
});

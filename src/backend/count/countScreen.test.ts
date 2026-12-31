// What Inventario opens with, against the real server (CU-11, RF-IN-06, RF-IN-07, RF-IN-10, RF-IN-13, RF-IN-03).
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { CountScreenData } from "@shared/count/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { addSale, ids, suppliers } from "./countFixtures";

const screen = async ({ request }: TestApp): Promise<CountScreenData> =>
  (await (await request("/api/count/count")).json()) as CountScreenData;

// The cutting disc and the screw are never counted; the wrench and the cement are.
const withSales = async (): Promise<TestApp> => {
  const app = await seededApp();
  await addSale(app, { id: "s1", day: "2026-12-15", lines: [{ productId: ids.cuttingDisc, quantity: 2 }] });
  await addSale(app, {
    id: "s2",
    day: "2026-12-10",
    lines: [
      { productId: ids.cuttingDisc, quantity: 1 },
      { productId: ids.wrench, quantity: 1 },
    ],
  });
  await addSale(app, { id: "s3", day: "2026-11-17", lines: [{ productId: ids.screw, quantity: 50 }] });
  // Out of the last 30 days, and a voided sale: neither counts.
  await addSale(app, { id: "s4", day: "2026-11-16", lines: [{ productId: ids.screw, quantity: 10 }] });
  await addSale(app, {
    id: "s5",
    day: "2026-12-14",
    lines: [{ productId: ids.tape, quantity: 1 }],
    isVoided: true,
  });
  return app;
};

describe("the screen of Inventario", () => {
  it("RF-IN-10: without sales the progress is 0 %, with the counted products and their value", async () => {
    const data = await screen(await seededApp());
    // Cement 7 × 2759.44 + wrench 3 × 9420.10 + glue 0 + silicone 12 × 3136.60 + cable 85.5 × 890.
    expect(data.progress).toEqual({ days: 30, percent: 0, counted: 5, value: 161_311 });
    expect([data.suggestions, data.countDiff, data.unitSteps]).toEqual([[], 1, { m: 0.5, kg: 0.1, l: 0.5 }]);
  });

  it("RF-IN-10: the share of the last days' sales whose product is counted; the best sellers weigh more", async () => {
    const data = await screen(await withSales());
    // Four sales of products in the last 30 days, one of them with the wrench.
    expect(data.progress.percent).toBe(25);
  });

  it("RF-IN-10: the days of Administración and the replacement cost with the last order's discount", async () => {
    const app = await withSales();
    await app.request("/api/admin/params", postJson({ values: { days: 3 } }));
    await app.db
      .insertInto("purchase_order")
      .values({
        id: "o1",
        number: 1,
        supplier_id: suppliers.erpa,
        status: "sent",
        discount_e2: 1000,
        created_at: "2026-12-01T15:00:00.000Z",
        created_day: "2026-12-01",
        sent_day: "2026-12-01",
      })
      .execute();
    await app.db
      .insertInto("purchase_order_line")
      .values({
        id: "o1-0",
        order_id: "o1",
        position: 0,
        product_id: ids.wrench,
        list_price_e4: 94_201_000,
        quantity_milli: 1000,
        discount_e2: null,
        received_milli: 0,
      })
      .execute();
    const { progress } = await screen(app);
    // Only the sale of the 15th is in the last 3 days; the wrench is worth 10 % less.
    expect(progress).toEqual({ days: 3, percent: 0, counted: 5, value: 161_311 - 2826 });
  });

  it("RF-IN-13: the best sellers not counted yet, by sales, with the part of the shop they are in", async () => {
    const app = await withSales();
    await app.db
      .updateTable("product")
      .set({ location: "Pasillo 4 · Estante A", min_stock_milli: 2500 })
      .where("id", "=", ids.cuttingDisc)
      .execute();
    const data = await screen(app);
    expect(data.suggestions).toEqual([
      { productId: ids.cuttingDisc, area: "Pasillo 4", sales: 2 },
      { productId: ids.screw, area: null, sales: 1 },
    ]);
    expect(data.places).toEqual({ [ids.cuttingDisc]: { location: "Pasillo 4 · Estante A", minStock: 2.5 } });
  });

  it("RF-IN-13: a discontinued product is not suggested", async () => {
    const app = await withSales();
    await app.db.updateTable("product").set({ status: "discontinued" }).where("id", "=", ids.screw).execute();
    expect((await screen(app)).suggestions.map(({ productId }) => productId)).toEqual([ids.cuttingDisc]);
  });

  it("RF-IN-06, RF-IN-07: a minimum without a location is a place too, and a location without a minimum", async () => {
    const app = await seededApp();
    await app.db.updateTable("product").set({ min_stock_milli: 4000 }).where("id", "=", ids.tape).execute();
    await app.db.updateTable("product").set({ location: "Depósito" }).where("id", "=", ids.cable).execute();
    expect((await screen(app)).places).toEqual({
      [ids.tape]: { location: null, minStock: 4 },
      [ids.cable]: { location: "Depósito", minStock: null },
    });
  });

  it("CU-11: how much each product sold and when it was last counted", async () => {
    const app = await withSales();
    app.setNow("2026-12-17T13:00:00.000Z");
    const { facts } = await screen(app);
    expect(facts[ids.cuttingDisc]).toEqual({ sold: 3, countedAt: null });
    expect(facts[ids.wrench]).toEqual({ sold: 1, countedAt: "16/12" });
    expect(facts[ids.contactCement]).toEqual({ sold: 0, countedAt: "16/12" });
    expect(facts[ids.tape]).toBeUndefined();
  });

  it("CU-11: «Contados hoy» lists today's counts, newest first, at the shop's time", async () => {
    const app = await seededApp();
    app.setNow("2026-12-16T16:30:00.000Z");
    await app.request("/api/count/save", postJson({ productId: ids.tape, quantity: 4 }));
    const { today, facts } = await screen(app);
    expect(today[0]).toEqual({ productId: ids.tape, quantity: 4, time: "13:30" });
    expect(today.slice(1).map(({ time }) => time)).toEqual(["12:00", "12:00", "12:00", "12:00", "12:00"]);
    expect(facts[ids.tape]).toEqual({ sold: 0, countedAt: "Hoy, 13:30" });
    // Counted again (corrected), it is once, with the last one.
    app.setNow("2026-12-16T16:31:00.000Z");
    await app.request("/api/count/save", postJson({ productId: ids.tape, quantity: 6 }));
    const corrected = (await screen(app)).today;
    expect(corrected[0]).toEqual({ productId: ids.tape, quantity: 6, time: "13:31" });
    expect(corrected).toHaveLength(6);
    app.setNow("2026-12-17T13:00:00.000Z");
    expect((await screen(app)).today).toEqual([]);
  });
});

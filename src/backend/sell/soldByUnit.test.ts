// RF-VE-18, RF-PR-13, RF-SC-15, CU-09, ADR-0023 §8: selling a product by the kilo, and what was being sold in the old unit when it changed: the same
// goods for the same money, out of the stock in the unit of now.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { bag, bagApp, codeOf, later, rowOfProduct, sellBy, withBag } from "@backend/app/saleUnitFixtures";
import { lineUnitPrice } from "@shared/sell/lineUnitPrice";
import { listPrices } from "@shared/sell/listPrices";
import type { ChargeLine, PriceCheck, SaleUnit } from "@shared/sell/types";
import { ids, line, sale } from "./sellFixtures";
import { anomalies, sendSale, setUp } from "./offlineSaleFixtures";

// The bag as a device shows it, in its unit.
const bagLine = (given: Partial<ChargeLine>, content: number | null = null): ChargeLine => {
  const facts = { id: bag, listIncludesVat: false, vatRate: 21, lastOrderDiscount: null };
  const intent = { productId: bag, quantity: 1, markup: 100, manualPrice: null, supplierDiscount: null };
  const one = { ...intent, ...given };
  return { ...one, unitPrice: lineUnitPrice(one, { ...facts, ...listPrices(50_000, content) }) ?? 0 };
};
const charge = (app: TestApp, lines: ChargeLine[], approval?: string): Promise<Response> => {
  later(app);
  return app.request("/api/sell/charge", postJson({ ...sale(lines), approval }));
};
const check = async (app: TestApp, lines: ChargeLine[]): Promise<PriceCheck> =>
  (await app.request("/api/sell/checkPrices", postJson({ lines }))).json() as Promise<PriceCheck>;
const totalOf = async (response: Response): Promise<number> =>
  ((await response.json()) as { total: number }).total;
const soldLines = ({ db }: TestApp) =>
  db
    .selectFrom("sale_line")
    .select(["quantity_milli", "unit_price_e4", "unit_cost_e4", "unit", "unit_content_milli"])
    .where("product_id", "=", bag)
    .execute();

describe("selling by the kilo", () => {
  it("RF-VE-18: 0,3 kg of the bag: its price, its cost and its stock, by the kilo", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    // 2.000 × 2 × 1,21 = 4.840 per kilo; 0,3 kg, 1.452 → 2.000.
    const response = await charge(app, [bagLine({ quantity: 0.3, unit: "kg" }, 25)]);
    expect([response.status, await totalOf(response)]).toEqual([200, 2000]);
    expect(await soldLines(app)).toEqual([
      {
        ...{ quantity_milli: 300, unit_price_e4: 48_400_000, unit_cost_e4: 24_200_000 },
        ...{ unit: "kg", unit_content_milli: 25_000 },
      },
    ]);
    expect((await rowOfProduct(app)).stock_milli).toBe(99_700);
    expect(await anomalies(app)).toEqual([]);
  });

  it("RF-PR-13: of a third of a peso, the device and the server have the same price; the whole bag costs the whole bag", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 3]);
    const whole = bagLine({ quantity: 3, unit: "kg" }, 3);
    expect(await check(app, [whole])).toMatchObject({ newPrices: [] });
    expect(await totalOf(await charge(app, [whole]))).toBe(121_000);
  });

  it("RF-AN-03 RF-PR-10: by hand, below cost is below the cost of the kilo", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    await charge(app, [bagLine({ manualPrice: 1000, unit: "kg" }, 25)]);
    const opened = await anomalies(app);
    expect(opened.map(({ type }) => type).sort()).toEqual(["belowCost", "manualPrice"]);
    expect(opened.find(({ type }) => type === "belowCost")?.data).toMatchObject({ cost: 2420 });
  });

  it("CU-08: sold to below zero, the anomaly says it in kilos", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    await charge(app, [bagLine({ quantity: 101, unit: "kg" }, 25)]);
    expect(await anomalies(app)).toMatchObject([
      { type: "negativeStock", data: { stockMilli: -1000, unit: "kg" } },
    ]);
  });

  it("RF-VE-07: 2,5 m of one whose list gives the metre, as always: nothing is kept apart of it", async () => {
    const app = await bagApp();
    const metres = line(ids.cable, { quantity: 2.5, unit: "m" });
    expect((await charge(app, [metres])).status).toBe(200);
    expect((await rowOfProduct(app, ids.cable)).stock_milli).toBe(83_000);
    const kept = await app.db.selectFrom("sale_line").select(["unit", "unit_content_milli"]).execute();
    expect(kept).toEqual([{ unit: null, unit_content_milli: null }]);
  });

  it("RF-PR-05: the last price by hand comes with the unit it was typed in", async () => {
    const app = await bagApp();
    await charge(app, [bagLine({ manualPrice: 90_000 })]);
    await sellBy(app, ["kg", 25]);
    const screen = (await (await app.request("/api/sell/sell")).json()) as { manualPrices: object };
    expect(screen.manualPrices).toMatchObject({ [bag]: { price: 90_000 } });
    const file = async (): Promise<unknown> =>
      (await (await app.request(`/api/product/file?id=${bag}`)).json()) as unknown;
    expect(await file()).toMatchObject({ file: { product: { lastManualPrice: { price: 3600 } } } });
    await charge(app, [bagLine({ manualPrice: 4000, unit: "kg" }, 25)]);
    await sellBy(app, null);
    expect(await file()).toMatchObject({ file: { product: { lastManualPrice: { price: 100_000 } } } });
  });
});

describe("what was being sold in the unit of before", () => {
  it.each<[string, SaleUnit | null | undefined]>([
    ["by units", null],
    ["by an app of before, which says no unit", undefined],
  ])("RF-VE-18: 1 bag, %s, is charged as a bag and takes 25 kg", async (_what, unit) => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    const one = bagLine(unit === undefined ? {} : { unit });
    expect(await check(app, [one])).toMatchObject({ newPrices: [] });
    // 50.000 × 2 × 1,21.
    expect(await totalOf(await charge(app, [one]))).toBe(121_000);
    expect(await soldLines(app)).toMatchObject([
      { quantity_milli: 1000, unit_price_e4: 1_210_000_000, unit: null, unit_content_milli: null },
    ]);
    expect((await rowOfProduct(app)).stock_milli).toBe(75_000);
  });

  it("RF-VE-18: 5 kg, once it is sold by units again, are 0,2 of a bag at the price of the kilo", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    await sellBy(app, null);
    expect(await totalOf(await charge(app, [bagLine({ quantity: 5, unit: "kg" }, 25)]))).toBe(25_000);
    expect((await rowOfProduct(app)).stock_milli).toBe(3800);
  });

  it("RF-PR-13: with the list changed too, the new price goes in the unit the device shows", async () => {
    const app = await bagApp();
    await sellBy(app, ["kg", 25]);
    await app.db.updateTable("product").set({ list_price_e4: 600_000_000 }).where("id", "=", bag).execute();
    const bags = await check(app, [bagLine({ unit: null })]);
    expect(bags).toMatchObject({ approval: null, newPrices: [{ id: bag, listPrice: 60_000 }] });
    expect(bags.newPrices[0]).not.toHaveProperty("content");
    expect((await check(app, [bagLine({ unit: "kg" }, 25)])).newPrices).toMatchObject([
      { listPrice: 2400, listedPrice: 60_000, content: 25 },
    ]);
  });

  it("RF-VE-18: in a unit it never had, nothing is charged", async () => {
    const app = await bagApp();
    expect(await codeOf(await charge(app, [bagLine({ unit: "l" }, 1)]))).toEqual([409, "unit_changed"]);
    expect((await rowOfProduct(app)).stock_milli).toBe(4000);
  });
});

describe("a sale that arrives later (CU-25)", () => {
  it("RF-SC-15: a bag sold in a cut, before it was sold by the kilo, is that bag", async () => {
    const { app, device } = await setUp();
    await withBag(app);
    await sellBy(app, ["kg", 25]);
    const sent = { lines: [bagLine({ unit: null })], total: 121_000 };
    expect(await sendSale(device, sent)).toMatchObject({ result: "recorded" });
    expect((await rowOfProduct(app)).stock_milli).toBe(75_000);
    expect(await anomalies(app)).toEqual([]);
  });

  it("RF-SC-16: in a unit it never had, somebody decides", async () => {
    const { app, device } = await setUp();
    await withBag(app);
    const wrong = { ...line(ids.wrench), unit: "l" as const };
    expect(await sendSale(device, { lines: [wrong] })).toMatchObject({ result: "review" });
    const [waiting] = await anomalies(app);
    expect(JSON.stringify(waiting?.data)).toContain("unit_changed");
  });
});

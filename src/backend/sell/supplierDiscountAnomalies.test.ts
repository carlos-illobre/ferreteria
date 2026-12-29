// RF-PR-14, RF-AN-03: the supplier's discount of a line is compared with the usual one, in a charge and in a sale that
// arrives later; a sale of $ 0 is always told. They never stop it (RF-AN-01).
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import type { ChargeLine } from "@shared/sell/types";
import { anomalies, sendSale, setUp, sold } from "./offlineSaleFixtures";
import { addOrder, ids, line, sale } from "./sellFixtures";

type Send = (lines: ChargeLine[]) => Promise<void>;
interface Shop {
  app: TestApp;
  send: Send;
}

// What the screen shows, with the seeded rounding and no surcharge.
const totalOf = (lines: ChargeLine[]): number =>
  Math.ceil(lines.reduce((sum, { unitPrice }) => sum + unitPrice, 0) / 1000) * 1000;

const charge = async (): Promise<Shop> => {
  const { app } = await setUp();
  const send: Send = async (lines) => {
    const response = await app.request("/api/sell/charge", postJson(sale(lines)));
    expect(await response.json()).toMatchObject({ total: totalOf(lines) });
  };
  return { app, send };
};

const arrival = async (): Promise<Shop> => {
  const { app, device } = await setUp();
  return { app, send: async (lines) => void (await sendSale(device, { lines, total: totalOf(lines) })) };
};

// By type; without the one of the stock: the glue was counted at zero.
const told = async (app: TestApp): Promise<unknown[]> =>
  (await anomalies(app))
    .filter(({ type }) => type !== "negativeStock")
    .map(({ type, data }) => [type, data])
    .sort(([one], [other]) => String(one).localeCompare(String(other)));

// ERPA's last order, with a 10 % discount; the glue is ERPA's too and was never ordered.
const ordered = (app: TestApp, discountE2 = 1000, number = 1): Promise<void> =>
  addOrder(app, { number, status: "sent", discountE2, sentDay: `2026-12-1${number}` });

// 9 420,10 + 21 %.
const cost = 11_398.321;

describe.each([
  ["a charge", charge],
  ["a sale that arrives later", arrival],
])("the supplier's discount in %s", (_, open) => {
  it("RF-PR-14: far from the usual one of the supplier, it is told and the sale is recorded", async () => {
    const { app, send } = await open();
    await ordered(app);
    await send([line(ids.superglue, { markup: 300, supplierDiscount: 60 })]);
    expect(await told(app)).toEqual([
      ["supplierDiscount", { productId: ids.superglue, discount: 60, usual: 10 }],
    ]);
    expect(await sold(app)).toHaveLength(1);
  });

  it("RF-PR-14: the supplier's usual one, or one near it, is not", async () => {
    const { app, send } = await open();
    await ordered(app, 2000, 1);
    await ordered(app, 1000, 2);
    await send([10, 20].map((supplierDiscount) => line(ids.superglue, { supplierDiscount })));
    expect(await told(app)).toEqual([]);
  });

  it("RF-PR-14: with an order of the product, its own discount is the usual one", async () => {
    const { app, send } = await open();
    await ordered(app, 6000);
    await send([line(ids.wrench, { supplierDiscount: 60 })]);
    expect(await told(app)).toEqual([]);
  });

  it("RF-PR-14: a supplier with no order has none", async () => {
    const { app, send } = await open();
    await send([line(ids.wrench, { markup: 100, supplierDiscount: 40 })]);
    expect(await told(app)).toEqual([
      ["supplierDiscount", { productId: ids.wrench, discount: 40, usual: 0 }],
    ]);
  });

  it("RF-AN-03: the cost a price is compared with is the one of the usual discount", async () => {
    const { app, send } = await open();
    await send([line(ids.wrench, { markup: 0, supplierDiscount: 20 })]);
    expect(await told(app)).toEqual([
      ["belowCost", { productId: ids.wrench, unitPrice: expect.closeTo(cost * 0.8), cost }],
    ]);
  });

  it("RF-AN-03, RF-PR-14: a sale of $ 0 is told and recorded", async () => {
    const { app, send } = await open();
    await send([line(ids.wrench, { supplierDiscount: 100 })]);
    expect(await told(app)).toEqual([
      ["belowCost", { productId: ids.wrench, unitPrice: 0, cost }],
      ["supplierDiscount", { productId: ids.wrench, discount: 100, usual: 0 }],
    ]);
    expect(await sold(app)).toMatchObject([{ total_cents: 0 }]);
  });

  it("RF-AN-03: a sale of $ 0 is told whatever the threshold of Administración", async () => {
    const { app, send } = await open();
    const updated_at = "2026-12-16T15:00:00.000Z";
    const params = ["belowCost", "manualTh"].map((id) => ({ id, value_e4: 1_000_000, updated_at }));
    await app.db.insertInto("param").values(params).execute();
    await send([line(ids.wrench, { supplierDiscount: 100 })]);
    expect(await told(app)).toEqual([["belowCost", { productId: ids.wrench, unitPrice: 0, cost }]]);
  });
});

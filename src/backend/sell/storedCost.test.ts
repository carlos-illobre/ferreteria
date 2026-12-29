// RF-PR-14, RF-CC-04, ADR-0039 §2: the cost stored with a sale is the one of the supplier's usual discount, whatever
// discount the device sent; Reportes' profit and what a customer owes come from it.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import type { ReportsData } from "@shared/reports/types";
import type { ChargeLine } from "@shared/sell/types";
import { debtShop } from "./debtShopFixtures";
import { sendSale, setUp } from "./offlineSaleFixtures";
import { addOrder, customerIds, ids, line, sale } from "./sellFixtures";

const account = { paymentMethod: "account", customerId: customerIds.account } as const;

const debtOf = async (app: TestApp): Promise<unknown> => {
  const debts = (await (await app.request("/api/customers/debts")).json()) as Record<string, number>;
  return debts[customerIds.account];
};
const costOf = async ({ db }: TestApp): Promise<number> =>
  (await db.selectFrom("sale_line").select("unit_cost_e4").executeTakeFirstOrThrow()).unit_cost_e4 / 10_000;
const buy = async (app: TestApp, bought: ChargeLine): Promise<void> => {
  expect((await app.request("/api/sell/charge", postJson(sale([bought], account)))).status).toBe(200);
};
// ERPA's last order, with the wrench alone: the glue is ERPA's too and has no order of its own.
const ordered = (app: TestApp, discountE2: number, number = 1): Promise<void> =>
  addOrder(app, { number, status: "sent", discountE2, sentDay: `2026-12-1${number}` });

// 9 420,10 + 21 %, and 7 399,90 + 21 % less the supplier's 10 %.
const wrenchCost = 11_398.321;
const glueCost = 8058.4911;

describe("what a customer owes of a product sold by hand", () => {
  it("RF-CC-04: with the supplier's discount Vender offers, the cost did not rise that day", async () => {
    const { app } = await setUp();
    await ordered(app, 1000);
    await buy(app, line(ids.superglue, { manualPrice: 12_000, supplierDiscount: 10 }));
    expect([await costOf(app), await debtOf(app)]).toEqual([glueCost, 12_000]);
  });

  it("RF-CC-04: sold with a markup and that discount, it owes what it was sold at", async () => {
    const { app } = await setUp();
    await ordered(app, 1000);
    const bought = line(ids.superglue, { supplierDiscount: 10 });
    await buy(app, bought);
    expect(await debtOf(app)).toBe(Math.round(bought.unitPrice));
  });

  // The supplier's discount then, and an order of the product itself after the sale.
  it.each([
    [10, 0],
    [20, 40],
    [40, 10],
  ])("RF-CC-04, RF-PR-08: it keeps the %i % it was sold with after an order at %i %", async (sent, later) => {
    const shop = await debtShop();
    await shop.order(ids.wrench, sent);
    const bought = line(ids.superglue, { supplierDiscount: sent });
    await shop.buy([bought]);
    await shop.order(ids.superglue, later);
    expect(await shop.debt()).toBe(Math.round(bought.unitPrice));
    await shop.importList({ productId: ids.superglue, price: 7399.9 * 1.5, at: "2026-12-16T15:00:00.000Z" });
    expect(await shop.debt()).toBe(Math.round(bought.unitPrice * 1.5));
  });

  it("RF-CC-04, RF-PR-08: without one accepted, it follows the product's last order", async () => {
    const shop = await debtShop();
    await shop.order(ids.wrench, 10);
    await shop.buy([line(ids.wrench, { lastOrderDiscount: 10 })]);
    await shop.order(ids.wrench, 40);
    expect(await shop.debt()).toBe(Math.round(wrenchCost * 0.6 * 1.5));
  });

  it("RF-CC-04: when the list rises, the debt rises the same, with that discount", async () => {
    const { app } = await setUp();
    await ordered(app, 1000);
    await buy(app, line(ids.superglue, { manualPrice: 12_000, supplierDiscount: 10 }));
    const list_price_e4 = Math.round(7399.9 * 1.5 * 10_000);
    await app.db.updateTable("product").set({ list_price_e4 }).where("id", "=", ids.superglue).execute();
    expect(await debtOf(app)).toBe(18_000);
  });

  it.each([
    [0, 20],
    [0, 60],
    [0, 100],
    [2000, 0],
  ])("RF-PR-14: the usual discount is %i hundredths and %i % came: it owes the same", async (usual, sent) => {
    const { app } = await setUp();
    if (usual) await ordered(app, usual);
    await buy(app, line(ids.wrench, { manualPrice: 17_000, supplierDiscount: sent }));
    expect(await costOf(app)).toBeCloseTo(wrenchCost * (1 - usual / 10_000));
    expect(await debtOf(app)).toBe(17_000);
  });

  it("RF-CC-04: a sale recorded before the usual discount was stored is compared with the one it has", async () => {
    const { app } = await setUp();
    await ordered(app, 1000);
    await buy(app, line(ids.superglue, { manualPrice: 12_000, supplierDiscount: 10 }));
    await app.db.updateTable("sale_line").set({ cost_discount_e2: null }).execute();
    expect(await debtOf(app)).toBe(12_000);
  });
});

describe("the estimated profit", () => {
  const profit = async (app: TestApp): Promise<number> =>
    ((await (await app.request("/api/reports/reports?month=2026-12")).json()) as ReportsData).periods.day
      .profit;
  // The same price, 17 097,48, with half the cost.
  const cheaper = line(ids.wrench, { supplierDiscount: 50, markup: 200 });

  it("RF-RE-02, RF-PR-14: the same price leaves the same profit whatever discount came", async () => {
    const { app } = await setUp();
    expect((await app.request("/api/sell/charge", postJson(sale([cheaper])))).status).toBe(200);
    expect(await profit(app)).toBe(Math.round(18_000 - wrenchCost));
  });

  it("RF-SC-15, RF-PR-14: in a sale that arrives later too", async () => {
    const { app, device } = await setUp();
    await sendSale(device, { lines: [cheaper] });
    expect(await profit(app)).toBe(Math.round(18_000 - wrenchCost));
  });

  it("RF-PR-14: the discount that came stays in the line, beside the one of its cost", async () => {
    const { app } = await setUp();
    await app.request("/api/sell/charge", postJson(sale([cheaper])));
    expect(
      await app.db.selectFrom("sale_line").select(["supplier_discount_e2", "cost_discount_e2"]).execute(),
    ).toEqual([{ supplier_discount_e2: 5000, cost_discount_e2: 0 }]);
  });
});

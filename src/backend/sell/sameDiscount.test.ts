// RF-CC-04, RF-PR-14: what a customer owes of a product sold by hand moves only with the list: the discount its cost had is
// kept with the sale, also the server's own, and both costs have it.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import type { ChargeLine } from "@shared/sell/types";
import { sendSale, setUp } from "./offlineSaleFixtures";
import { addOrder, customerIds, ids, line, sale, suppliers } from "./sellFixtures";

const account = { paymentMethod: "account", customerId: customerIds.account } as const;
const list = 9420.1;
const byHand = (given: Partial<ChargeLine> = {}): ChargeLine =>
  line(ids.wrench, { manualPrice: 12_000, ...given });

const buy = async (app: TestApp, bought: ChargeLine): Promise<void> => {
  expect((await app.request("/api/sell/charge", postJson(sale([bought], account)))).status).toBe(200);
};
const debtOf = async (app: TestApp): Promise<unknown> => {
  const debts = (await (await app.request("/api/customers/debts")).json()) as Record<string, number>;
  return debts[customerIds.account];
};
// An order of the wrench.
const order = (app: TestApp, number: number, discountE2: number): Promise<void> =>
  addOrder(app, { number, status: "sent", discountE2, sentDay: `2026-12-1${number}` });
const setList = (app: TestApp, by: number) =>
  app.db
    .updateTable("product")
    .set({ list_price_e4: Math.round(list * by * 10_000) })
    .where("id", "=", ids.wrench)
    .execute();
// «Usar el precio de la factura» (RF-AN-02): 20 % under the list.
const keepInvoicePrice = (app: TestApp) =>
  app.db
    .insertInto("invoice_cost")
    .values({
      ...{ product_id: ids.wrench, cost_e4: Math.round(list * 8000), list_price_e4: list * 10_000 },
      ...{ day: "2026-12-16", created_at: "2026-12-16T15:00:00.000Z" },
    })
    .execute();

describe("a later order or invoice price, with the same list", () => {
  it.each([
    ["no order before, one at 10 %", null, 1000],
    ["one at 10 % before, one at 0 %", 1000, 0],
    ["one at 10 % before, one at 40 %", 1000, 4000],
  ])("RF-CC-04: %s: it owes the same", async (_, before, after) => {
    const { app } = await setUp();
    if (before !== null) await order(app, 1, before);
    await buy(app, byHand());
    await order(app, 2, after);
    expect(await debtOf(app)).toBe(12_000);
    await setList(app, 1.5);
    expect(await debtOf(app)).toBe(18_000);
  });

  it("RF-CC-04, RF-AN-02: the invoice's price kept after the sale: it owes the same", async () => {
    const { app } = await setUp();
    await buy(app, byHand());
    await keepInvoicePrice(app);
    expect(await debtOf(app)).toBe(12_000);
  });

  it("RF-CC-04, RF-AN-02: the invoice's price kept before it: the debt rises what the list rises", async () => {
    const { app } = await setUp();
    await keepInvoicePrice(app);
    await buy(app, byHand());
    await setList(app, 1.5);
    expect(await debtOf(app)).toBe(18_000);
  });
});

describe("the cost of the day it was sold", () => {
  it("RF-CC-04, RF-SC-15: a list that came before the sale arrived raises what it owes", async () => {
    const { app, device } = await setUp();
    app.setNow("2026-12-16T18:00:00.000Z");
    await app.db
      .insertInto("list_import")
      .values({
        ...{ id: "import-1", supplier_id: suppliers.erpa, file_name: "Lista.xlsx", day: "2026-12-16" },
        ...{ imported_at: "2026-12-16T17:00:00.000Z", product_count: 1, new_count: 0, up_count: 1 },
        ...{ down_count: 0, gone_count: 0, unread_count: 0, average_change_e2: 5000 },
      })
      .execute();
    await app.db
      .insertInto("list_price_change")
      .values({
        ...{ import_id: "import-1", product_id: ids.wrench },
        ...{ before_e4: list * 10_000, now_e4: list * 15_000 },
      })
      .execute();
    await setList(app, 1.5);
    await sendSale(device, { ...account, lines: [byHand()], total: 12_000 });
    expect(await debtOf(app)).toBe(18_000);
  });
});

describe("the sales recorded before the discount of their cost was kept", () => {
  // Their cost had the discount that came.
  const asBefore = (app: TestApp, unit_cost_e4: number) =>
    app.db.updateTable("sale_line").set({ cost_discount_e2: null, unit_cost_e4 }).execute();

  it("RF-CC-04: the one that came, also for a product with an order of its own", async () => {
    const { app } = await setUp();
    await order(app, 1, 1000);
    await buy(app, byHand({ supplierDiscount: 20 }));
    await asBefore(app, Math.round(list * 1.21 * 8000));
    expect(await debtOf(app)).toBe(12_000);
  });

  it("RF-CC-04: none came: the product's own", async () => {
    const { app } = await setUp();
    await order(app, 1, 1000);
    await buy(app, byHand());
    await asBefore(app, Math.round(list * 1.21 * 9000));
    expect(await debtOf(app)).toBe(12_000);
  });
});

it("RF-CC-04: a large amount is exact to the peso", async () => {
  const { app } = await setUp();
  await buy(app, byHand({ manualPrice: 9_000_000 }));
  await setList(app, 4 / 3);
  expect(await debtOf(app)).toBe(12_000_000);
});

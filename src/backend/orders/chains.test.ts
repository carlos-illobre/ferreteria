// RF-CO-05: an order's discounts one over another, against the real server: kept through everything that writes the order
// again, and still read by what came before them (a screen still open, a version put back).
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { sellProducts } from "@backend/app/sellProducts";
import { seededAt } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { seed } from "@backend/db/seed/orders";

import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";
import { orderTotals } from "@shared/orders/orderTotals";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { ProductScreenData } from "@shared/product/types";
import type { PriceFacts } from "@shared/sell/types";
import type { Order, SaveDraft } from "@shared/orders/types";
import { erpaDraft, ids, orderData, ordersApp, postNew, postSend, postStatus } from "./orderFixtures";
import { readOrders } from "./readOrders";

const chain = [1000, 500, 300];
const own = [1000, 500, 300, 200];
const lines: SaveDraft["lines"] = [
  { productId: ids.wrench, quantity: 6, discount: null, discounts: null },
  { productId: ids.superglue, quantity: 12, discount: 18.72, discounts: own },
];
const chained = (app: TestApp, change: Partial<SaveDraft> = {}): Promise<Order> =>
  erpaDraft(app, { discount: 17.07, discounts: chain, lines, ...change });

const chainsOf = (order: Order): unknown[] => [order.discounts, ...order.lines.map((line) => line.discounts)];
const kept = [chain, null, own];

const post = async <Answer>(app: TestApp, path: string, body: object): Promise<Answer> =>
  (await (await app.request(`/api/orders/${path}`, postJson(body))).json()) as Answer;

describe("the discounts of an order, one over another", () => {
  it("RF-CO-05: kept as typed, with the single one they are worth", async () => {
    const order = await chained(await ordersApp());
    expect(chainsOf(order)).toEqual(kept);
    expect([order.discount, order.lines[1]?.discount]).toEqual([17.07, 18.72]);
  });

  it("RF-CO-05: they survive a product added, sending it and its «Deshacer»", async () => {
    const app = await ordersApp();
    const { id } = await chained(app);
    expect(chainsOf(await post<Order>(app, "add", { productId: ids.wrench }))).toEqual(kept);
    const sent = (await (await postSend(app, id)).json()) as Order;
    expect(chainsOf(sent)).toEqual(kept);
    // 9420,10 × 7 × 0,82935 + 6500 × 12 × 0,812763
    expect(sent.sentTotal).toEqual({ net: 118_083.43, lines: 2 });
    const draft = (await (await postStatus(app, { orderId: id, from: "sent", to: "draft" })).json()) as Order;
    expect(chainsOf(draft)).toEqual(kept);
  });

  it("RF-CO-05: the next order to the supplier starts with the last one's, and its screen knows them", async () => {
    const app = await ordersApp();
    expect((await orderData(app, (await postNew(app, "ERPA")).id))?.lastDiscounts).toEqual([]);
    await postSend(app, (await chained(app)).id);
    const next = await postNew(app, "ERPA");
    expect([next.discounts, next.lines]).toEqual([chain, []]);
    expect((await orderData(app, next.id))?.lastDiscounts).toEqual(chain);
  });

  it("RF-CO-05: a product's own stay when the order's change, also if they become the same", async () => {
    const app = await ordersApp();
    await chained(app);
    expect(chainsOf(await chained(app, { discounts: own }))).toEqual([own, null, own]);
    expect(chainsOf(await chained(app, { discounts: [] }))).toEqual([[], null, own]);
  });

  it("RF-CO-05: a screen of before sends only the single one: the same keeps them, another takes their place", async () => {
    const app = await ordersApp();
    await chained(app);
    const old = lines.map(({ productId, quantity, discount }) => ({ productId, quantity, discount }));
    expect(chainsOf(await erpaDraft(app, { discount: 17.07, lines: old }))).toEqual(kept);
    const changed = old.map((line) => ({ ...line, discount: 20 }));
    expect(chainsOf(await erpaDraft(app, { discount: 12, lines: changed }))).toEqual([
      [1200],
      [2000],
      [2000],
    ]);
  });

  it("RF-CO-05: a version of before put back changes the single one alone: then it rules", async () => {
    const app = await ordersApp();
    const { id } = await chained(app);
    await app.db.updateTable("purchase_order").set({ discount_e2: 1200 }).execute();
    await app.db
      .updateTable("purchase_order_line")
      .set({ discount_e2: 0 })
      .where("discount_chain", "is not", null)
      .execute();
    expect(chainsOf((await orderData(app, id))?.order as Order)).toEqual([[1200], null, []]);
  });

  it.each([
    ["a whole discount among others", { discounts: [1000, 10_000] }],
    ["a discount of 0", { discounts: [0] }],
    ["a surcharge", { discounts: [1000, -300] }],
    ["more than ten", { discounts: Array<number>(11).fill(100) }],
    ["part of a hundredth", { discounts: [10.5] }],
    ["a line's, the same", { lines: [{ ...lines[0], discounts: [0] }] }],
  ])("RF-CO-05: %s is rejected with 400", async (_, change) => {
    const app = await ordersApp();
    const { id } = await postNew(app, "ERPA");
    const body = { orderId: id, discount: 0, expectedOn: null, lines, ...change };
    expect((await app.request("/api/orders/draft", postJson(body))).status).toBe(400);
  });

  it("RF-CO-05: an old order of 100 % is read and saved again", async () => {
    const app = await ordersApp();
    await erpaDraft(app, { discount: 100 });
    expect((await erpaDraft(app, { discount: 100, discounts: [10_000] })).discounts).toEqual([10_000]);
  });
});

describe("the orders of before", () => {
  it("RF-CO-05: with one discount each, the invented orders total exactly what they did", async () => {
    const app = await ordersApp();
    await seed(app.db, new Date(seededAt));
    const before = ({ lines: each, discount }: Order): number =>
      Math.round(
        100 *
          each.reduce(
            (sum, { offer, listPrice, quantity }) =>
              sum + (offer?.price ?? listPrice) * (1 - discount / 100) * quantity,
            0,
          ),
      );
    const orders = await readOrders(app.db);
    expect(orders).toHaveLength(5);
    for (const order of orders) {
      const { netCents } = orderTotals(order);
      expect(netCents).toBe(before(order));
      if (order.sentTotal) expect(netCents).toBe(Math.round(order.sentTotal.net * 100));
    }
  });
});

describe("the price that comes from them (RF-PR-08)", () => {
  it("RF-PR-13: the device and the server price with the single one; the row says each of them", async () => {
    const app = await ordersApp();
    await postSend(app, (await chained(app)).id);
    const { rows } = (await (await app.request("/api/catalog/changes?since=1")).json()) as CatalogChanges;
    const wrench = rows.find(({ id }) => id === ids.wrench) as CatalogRow;
    expect([wrench.lastOrderDiscount, wrench.lastOrderChain]).toEqual([17.07, chain]);
    const server = (await sellProducts(app.db, [ids.wrench])).get(ids.wrench) as PriceFacts;
    expect(priceFromCost(wrench, 50, null)).toEqual(priceFromCost(server, 50, null));
    const { file } = (await (
      await app.request(`/api/product/file?id=${ids.wrench}`)
    ).json()) as ProductScreenData;
    expect(file.product.lastOrderChain).toEqual(chain);
  });
});

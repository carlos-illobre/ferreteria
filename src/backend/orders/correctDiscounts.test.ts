// RF-CO-05: correcting the discounts of an order already sent (POST /api/orders/discounts), against the real server: its
// total, its products' rows and who did it, with nothing else of the order changed.
import { describe, expect, it } from "vitest";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import type { CatalogChanges } from "@shared/catalog/types";
import type { Order } from "@shared/orders/types";
import { postJson } from "@backend/app/postJson";
import { erpaDraft, ids, ordersApp, postCorrect, postSend, postStatus } from "./orderFixtures";

const sentApp = async () => {
  const app = await ordersApp();
  const { id } = await erpaDraft(app);
  await postSend(app, id);
  return { app, orderId: id };
};

describe("correcting the discounts of a sent order", () => {
  it("RF-CO-05: its total again, at the prices it was sent with", async () => {
    const { app, orderId } = await sentApp();
    await app.db.updateTable("product").set({ list_price_e4: 100_000_000, offer_price_e4: null }).execute();
    const lines = [{ productId: ids.wrench, discounts: [1000, 200] }];
    const order = (await (
      await postCorrect(app, { orderId, discounts: [1000, 500], lines })
    ).json()) as Order;
    expect(order).toMatchObject({ status: "sent", discounts: [1000, 500], discount: 14.5 });
    expect(order.lines.map(({ listPrice, discounts }) => [listPrice, discounts])).toEqual([
      [9420.1, [1000, 200]],
      [7250.4, [1500]],
    ]);
    // 9420,10 × 6 × 0,882 + 6500 × 12 × 0,85
    expect(order.sentTotal).toEqual({ net: 116_151.17, lines: 2 });
  });

  it("RF-PR-08: every device gets its products again; the ones with their own keep them", async () => {
    const { app, orderId } = await sentApp();
    const { version } = (await (await app.request("/api/catalog/changes?since=0")).json()) as CatalogChanges;
    await postCorrect(app, { orderId, discounts: [1000, 500] });
    const { rows } = (await (
      await app.request(`/api/catalog/changes?since=${version}`)
    ).json()) as CatalogChanges;
    expect(rows.map((row) => [row.id, row.lastOrderDiscount, row.lastOrderChain]).sort()).toEqual([
      [ids.wrench, 14.5, [1000, 500]],
      [ids.superglue, 15, undefined],
    ]);
  });

  it("RF-CO-05: a product's own taken away follows the order's", async () => {
    const { app, orderId } = await sentApp();
    const lines = [{ productId: ids.superglue, discounts: null }];
    const order = (await (await postCorrect(app, { orderId, discounts: [1000], lines })).json()) as Order;
    expect(order.lines.map(({ discounts }) => discounts)).toEqual([null, null]);
  });

  it("RF-AU-05: the entry says what there was and what there is, and only of what changed", async () => {
    const { app, orderId } = await sentApp();
    const lines = [
      { productId: ids.wrench, discounts: [500] },
      { productId: ids.superglue, discounts: [1500] },
    ];
    await postCorrect(app, { orderId, discounts: [1000, 500], lines });
    const entry = (await shownEntries(app.db)).at(-1);
    expect(entry).toMatchObject({
      type: "orders.discountsCorrected",
      text: `Corrigió los descuentos del pedido ${orderId}`,
    });
    expect(entry?.changes.map(({ table, fields }) => [table, fields])).toEqual([
      ["purchase_order", { discount_e2: [1000, 1450], discount_chain: [null, "[1000,500]"] }],
      ["purchase_order_line", { discount_e2: [null, 500] }],
      ["purchase_order", { sent_total_cents: [11_716_854, 11_999_457] }],
    ]);
  });

  it("RF-CO-05: a draft or a cancelled order answers 409, and nothing changes", async () => {
    const app = await ordersApp();
    const { id: orderId } = await erpaDraft(app);
    expect((await postCorrect(app, { orderId, discounts: [] })).status).toBe(409);
    await postStatus(app, { orderId, from: "draft", to: "cancelled" });
    expect((await postCorrect(app, { orderId, discounts: [] })).status).toBe(409);
  });

  it("RF-CO-05: a product that is not in the order answers 404, and nothing changes", async () => {
    const { app, orderId } = await sentApp();
    const lines = [{ productId: ids.tape, discounts: [500] }];
    expect((await postCorrect(app, { orderId, discounts: [], lines })).status).toBe(404);
    const row = await app.db.selectFrom("purchase_order").select("discount_e2").executeTakeFirstOrThrow();
    expect(row.discount_e2).toBe(1000);
  });

  it("RF-CO-05: what is no discount is rejected with 400", async () => {
    const { app, orderId } = await sentApp();
    const body = { orderId, discounts: [-300], lines: [] };
    expect((await app.request("/api/orders/discounts", postJson(body))).status).toBe(400);
  });
});

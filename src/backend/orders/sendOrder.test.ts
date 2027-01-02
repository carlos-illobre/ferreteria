// Marking an order as sent (CU-12, RF-CO-01, RF-LP-16, RF-PR-08), against the real server.
import { describe, expect, it } from "vitest";
import type { CatalogChanges } from "@shared/catalog/types";
import type { Order } from "@shared/orders/types";
import { postJson } from "@backend/app/postJson";
import { erpaDraft, ids, orderData, postNew, ordersApp, postSend } from "./orderFixtures";

describe("sending an order (POST /api/orders/send)", () => {
  it("RF-CO-01: sent today, with the day it is expected and its total without VAT and lines fixed", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    const sent = (await (await postSend(app, id, "2026-12-21")).json()) as Order;
    // 9420.10 × 6 × 0.90 + 6500 × 12 × 0.85
    expect(sent).toMatchObject({
      status: "sent",
      sentOn: "2026-12-16",
      expectedOn: "2026-12-21",
      sentTotal: { net: 117168.54, lines: 2 },
    });
  });

  it("RF-LP-16: the prices are fixed with the list's of the day it is sent", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await app.db.updateTable("product").set({ list_price_e4: 100_000_000, offer_price_e4: null }).execute();
    const sent = (await (await postSend(app, id)).json()) as Order;
    expect(sent.lines.map(({ listPrice, offer }) => [listPrice, offer])).toEqual([
      [10_000, null],
      [10_000, null],
    ]);
  });

  it("RF-PR-16: an order sent keeps the VAT rate it was sent with; a draft pays the one of today", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    await postNew(app, "ERPA");
    const draft = await erpaDraft(app);
    await app.request("/api/admin/params", postJson({ values: { vat: 10.5 } }));
    const ratesOf = async (orderId: string): Promise<number[] | undefined> =>
      (await orderData(app, orderId))?.order.lines.map(({ vatRate }) => vatRate);
    expect(await ratesOf(id)).toEqual([21, 21]);
    expect(await ratesOf(draft.id)).toEqual([10.5, 10.5]);
    // Sent before its rate was kept: the product's.
    await app.db
      .updateTable("purchase_order_line")
      .set({ vat_rate_e2: null, is_list_with_vat: null })
      .execute();
    expect(await ratesOf(id)).toEqual([10.5, 10.5]);
  });

  it("RF-PR-08: its discount becomes its products' price base: the catalog version goes up", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    const { rows } = (await (await app.request("/api/catalog/changes?since=1")).json()) as CatalogChanges;
    expect(rows.map(({ id: productId, lastOrderDiscount }) => [productId, lastOrderDiscount])).toEqual([
      [ids.wrench, 10],
      [ids.superglue, 15],
    ]);
  });

  it("RF-CO-01: an empty order is not sent: 409", async () => {
    const app = await ordersApp();
    const { id } = await postNew(app, "ERPA");
    expect((await postSend(app, id)).status).toBe(409);
    expect((await postNew(app, "ERPA")).status).toBe("draft");
  });

  it("RF-CO-06: an order already sent is not sent again: 409", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    expect((await postSend(app, id)).status).toBe(409);
  });

  it("CU-12: an order that does not exist answers 404", async () => {
    expect((await postSend(await ordersApp(), "P-0099")).status).toBe(404);
  });

  it.each([[{ orderId: "P-0001", expectedOn: "pronto" }], [{ orderId: "P-0001" }]])(
    "RF-CO-01: %j is rejected with 400",
    async (body) => {
      const app = await ordersApp();
      await erpaDraft(app);
      expect((await app.request("/api/orders/send", postJson(body))).status).toBe(400);
    },
  );

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it answers the same and is sent once", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    const key = { "Idempotency-Key": "send-1" };
    const body = postJson({ orderId: id, expectedOn: null }, key);
    const first = await (await app.request("/api/orders/send", body)).json();
    const again = await app.request("/api/orders/send", postJson({ orderId: id, expectedOn: null }, key));
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual(first);
  });
});

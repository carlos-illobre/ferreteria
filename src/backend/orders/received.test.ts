// What an order shows once something arrived (CU-12, RF-CO-06): Recepción (CU-13) adds what came; here, as if it had.
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { OrderStatus } from "@shared/orders/types";
import { erpaDraft, ids, orderData, ordersApp, postStatus, postSend } from "./orderFixtures";

const receive = async ({ db }: TestApp, status: OrderStatus, wrenches: number): Promise<void> => {
  await db.updateTable("purchase_order").set({ status, received_day: "2026-12-18" }).execute();
  await db.updateTable("purchase_order_line").set({ received_milli: 12_000 }).execute();
  await db
    .updateTable("purchase_order_line")
    .set({ received_milli: wrenches * 1000 })
    .where("product_id", "=", ids.wrench)
    .execute();
};

describe("an order's lines", () => {
  it("ADR-0026 §1: a product with a photo shows its small one", async () => {
    const app = await ordersApp();
    await app.db
      .updateTable("product")
      .set({ thumb_hash: "a".repeat(64) })
      .where("id", "=", ids.wrench)
      .execute();
    const { lines } = await erpaDraft(app);
    expect(lines[0]?.photoUrl).toBe(`/api/files/${"a".repeat(64)}.webp`);
  });

  it("RF-LP-16: taken on offer, it keeps the offer's price once the list no longer says until when", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await app.db.updateTable("product").set({ offer_until_day: null }).execute();
    expect((await orderData(app, id))?.order.lines[1]?.offer).toEqual({ price: 6500, until: "" });
  });
});

describe("an order something arrived of", () => {
  it("RF-CO-06: partly received: how much came of each line and what is missing", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    await receive(app, "partial", 5);
    const order = (await orderData(app, id))?.order;
    expect(order?.lines.map(({ received }) => received)).toEqual([5, 12]);
    expect(order).toMatchObject({
      receivedOn: "2026-12-18",
      missing: { text: expect.any(String), short: "Falta 1 de 6" },
    });
  });

  it("RF-CO-06: received: nothing is missing; partly received can still be cancelled", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    await receive(app, "received", 6);
    expect((await orderData(app, id))?.order.missing).toBeNull();
    await app.db.updateTable("purchase_order").set({ status: "partial" }).execute();
    expect((await postStatus(app, { orderId: id, from: "partial", to: "cancelled" })).status).toBe(200);
  });
});

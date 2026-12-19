// Cancelling an order and the «Deshacer» of a change of state (CU-12, RF-CO-06; ADR-0027 §2, ADR-0037), against
// the real server.
import { describe, expect, it } from "vitest";
import type { Order } from "@shared/orders/types";
import { dailyTask } from "@backend/daily/lateOrders";
import { postJson } from "@backend/app/postJson";
import { erpaDraft, postNew, ordersApp, postStatus, postSend } from "./orderFixtures";

const answer = async (response: Response): Promise<Order> => (await response.json()) as Order;

describe("the state of an order (POST /api/orders/status)", () => {
  it("RF-CO-06: a draft cancelled today; «Deshacer» puts it back", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    expect(
      await answer(await postStatus(app, { orderId: id, from: "draft", to: "cancelled" })),
    ).toMatchObject({
      status: "cancelled",
      cancelledOn: "2026-12-16",
    });
    expect(
      await answer(await postStatus(app, { orderId: id, from: "cancelled", to: "draft" })),
    ).toMatchObject({
      status: "draft",
      cancelledOn: null,
    });
  });

  it("RF-CO-01: «Deshacer» of sending it: a draft again, without the sending", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    expect(await answer(await postStatus(app, { orderId: id, from: "sent", to: "draft" }))).toMatchObject({
      status: "draft",
      sentOn: null,
      sentTotal: null,
    });
  });

  it("ADR-0037: a late order cancelled closes its anomaly", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id, "2026-12-10");
    await dailyTask({
      db: app.db,
      filesDir: app.filesDir,
      clock: () => new Date("2026-12-16T15:00:00.000Z"),
    });
    await postStatus(app, { orderId: id, from: "sent", to: "cancelled" });
    const anomalies = await app.db.selectFrom("anomaly").select(["type", "closed_at"]).execute();
    expect(anomalies).toEqual([{ type: "lateOrder", closed_at: "2026-12-16T15:00:00.000Z" }]);
  });

  it("ADR-0022 §5: an order no longer in the state it comes from answers 409", async () => {
    const app = await ordersApp();
    const { id } = await postNew(app, "ERPA");
    expect((await postStatus(app, { orderId: id, from: "sent", to: "cancelled" })).status).toBe(409);
    expect((await postNew(app, "ERPA")).status).toBe("draft");
  });

  it("CU-12: an order that does not exist answers 404", async () => {
    expect(
      (await postStatus(await ordersApp(), { orderId: "P-0099", from: "draft", to: "cancelled" })).status,
    ).toBe(404);
  });

  it.each([
    ["received is Recepción's (CU-13)", { from: "sent", to: "received" }],
    ["a received order is not cancelled", { from: "received", to: "cancelled" }],
    ["sending goes through /send", { from: "draft", to: "sent" }],
    ["a state that does not exist", { from: "draft", to: "lost" }],
  ])("RF-CO-06: %s: 400", async (_, change) => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    expect((await postStatus(app, { orderId: id, ...change })).status).toBe(400);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is done once", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    const key = { "Idempotency-Key": "cancel-1" };
    const cancel = { orderId: id, from: "draft", to: "cancelled" };
    await app.request("/api/orders/status", postJson(cancel, key));
    await postStatus(app, { orderId: id, from: "cancelled", to: "draft" });
    expect((await app.request("/api/orders/status", postJson(cancel, key))).status).toBe(200);
    expect((await postNew(app, "ERPA")).id).toBe(id);
  });
});

describe("taking a new draft away (POST /api/orders/delete)", () => {
  it("CU-12: the «Deshacer» of a draft just started takes it away; its number is not given again", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    expect(await (await app.request("/api/orders/delete", postJson({ orderId: id }))).json()).toEqual({
      orderId: id,
    });
    expect(await app.db.selectFrom("purchase_order_line").selectAll().execute()).toEqual([]);
    expect((await postNew(app, "ERPA")).id).toBe("P-0002");
  });

  it("ADR-0022 §5: only a draft: 409; one that does not exist: 404; a bad id: 400", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    const remove = (orderId: string) => app.request("/api/orders/delete", postJson({ orderId }));
    expect((await remove(id)).status).toBe(409);
    expect((await remove("P-0099")).status).toBe(404);
    expect((await remove("borrador")).status).toBe(400);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it answers the same", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    const key = { "Idempotency-Key": "delete-1" };
    await app.request("/api/orders/delete", postJson({ orderId: id }, key));
    expect((await app.request("/api/orders/delete", postJson({ orderId: id }, key))).status).toBe(200);
  });
});

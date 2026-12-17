// Adding a product of the catalog to its supplier's draft (CU-12 step 1, RF-LP-15) and the menu's count of the orders
// that wait for their goods (RF-CO-06), against the real server.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import type { AwaitingOrders, Order } from "@shared/orders/types";
import { erpaDraft, ids, ordersApp, postNew, postSend, postStatus } from "./orderFixtures";

const postAdd = async (app: TestApp, productId: string, key?: string): Promise<Response> =>
  app.request("/api/orders/add", postJson({ productId }, key ? { "Idempotency-Key": key } : {}));

const added = async (app: TestApp, productId: string): Promise<Order> =>
  (await (await postAdd(app, productId)).json()) as Order;

const quantities = (order: Order): [string | null, number][] =>
  order.lines.map(({ productId, quantity }) => [productId, quantity]);

describe("adding a product to its supplier's draft (POST /api/orders/add)", () => {
  it("RF-LP-15: without a draft, one is made with the product, one of it, at its list price", async () => {
    const order = await added(await ordersApp(), ids.wrench);
    expect(order).toMatchObject({ id: "P-0001", supplier: "ERPA", status: "draft" });
    expect(quantities(order)).toEqual([[ids.wrench, 1]]);
  });

  it("RF-LP-15: in the supplier's draft, one more of a product already in it, or a new line at the end", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    expect(quantities(await added(app, ids.wrench))).toEqual([
      [ids.wrench, 7],
      [ids.superglue, 12],
    ]);
    const order = await added(app, ids.tape);
    expect([order.id, quantities(order).at(-1)]).toEqual([id, [ids.tape, 1]]);
  });

  it("CU-12: a sent order is left alone: a new draft is made", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    expect((await added(app, ids.wrench)).id).not.toBe(id);
  });

  it("RF-LP-15: a product that does not exist answers 404", async () => {
    expect((await postAdd(await ordersApp(), "nadie")).status).toBe(404);
  });

  it.each([[{}], [{ productId: "" }], [{ productId: 3 }]])(
    "RF-LP-15: %j is rejected with 400",
    async (body) => {
      const app = await ordersApp();
      expect((await app.request("/api/orders/add", postJson(body))).status).toBe(400);
    },
  );

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it adds once", async () => {
    const app = await ordersApp();
    await postAdd(app, ids.wrench, "add-wrench");
    const again = (await (await postAdd(app, ids.wrench, "add-wrench")).json()) as Order;
    expect(quantities(again)).toEqual([[ids.wrench, 1]]);
  });
});

describe("the orders that wait for their goods (GET /api/orders/awaiting)", () => {
  it("RF-CO-06: the menu's badge counts the sent and the partly received ones, not drafts nor cancelled", async () => {
    const app = await ordersApp();
    const awaiting = async (): Promise<AwaitingOrders> =>
      (await (await app.request("/api/orders/awaiting")).json()) as AwaitingOrders;
    expect(await awaiting()).toEqual({ awaiting: 0 });
    const { id } = await erpaDraft(app);
    await postNew(app, "3GE");
    await postSend(app, id);
    expect(await awaiting()).toEqual({ awaiting: 1 });
    await postStatus(app, { orderId: id, from: "sent", to: "cancelled" });
    expect(await awaiting()).toEqual({ awaiting: 0 });
  });
});

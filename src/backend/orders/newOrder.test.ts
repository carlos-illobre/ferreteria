// Starting an order (CU-12, RF-CO-05; ADR-0022 §5), against the real server: correlative numbers, one draft per
// supplier, the discount of the last order.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { erpaDraft, postNew, ordersApp, postSend } from "./orderFixtures";

describe("a new order (POST /api/orders/new)", () => {
  it("CU-12: a draft to the supplier, empty, started today and expected in three days", async () => {
    expect(await postNew(await ordersApp(), "ERPA")).toEqual({
      id: "P-0001",
      supplier: "ERPA",
      status: "draft",
      discounts: [],
      discount: 0,
      lines: [],
      createdOn: "2026-12-16",
      sentOn: null,
      expectedOn: "2026-12-19",
      receivedOn: null,
      cancelledOn: null,
      missing: null,
      sentTotal: null,
    });
  });

  it("ADR-0022 §5: the numbers are correlative, whatever the supplier", async () => {
    const app = await ordersApp();
    const ids = [];
    for (const supplier of ["ERPA", "3GE", "IXNOVA"]) ids.push((await postNew(app, supplier)).id);
    expect(ids).toEqual(["P-0001", "P-0002", "P-0003"]);
  });

  it("CU-12: a supplier with a draft gets that one, not a new one", async () => {
    const app = await ordersApp();
    const draft = await erpaDraft(app);
    expect(await postNew(app, "ERPA")).toEqual(draft);
  });

  it("RF-CO-05: it starts with the discount of the last order sent to the supplier", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app, { discount: 12.5 });
    await postSend(app, id);
    expect((await postNew(app, "ERPA")).discount).toBe(12.5);
    expect((await postNew(app, "3GE")).discount).toBe(0);
  });

  it("CU-12: a supplier that does not exist answers 404", async () => {
    const app = await ordersApp();
    expect((await app.request("/api/orders/new", postJson({ supplier: "Nadie" }))).status).toBe(404);
  });

  it.each([[{}], [{ supplier: "" }], [{ supplier: 3 }]])("CU-12: %j is rejected with 400", async (body) => {
    const app = await ordersApp();
    expect((await app.request("/api/orders/new", postJson(body))).status).toBe(400);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it answers the same order", async () => {
    const app = await ordersApp();
    const key = { "Idempotency-Key": "new-erpa" };
    const first = await (await app.request("/api/orders/new", postJson({ supplier: "ERPA" }, key))).json();
    expect(await (await app.request("/api/orders/new", postJson({ supplier: "ERPA" }, key))).json()).toEqual(
      first,
    );
    expect((await postNew(app, "3GE")).id).toBe("P-0002");
  });
});

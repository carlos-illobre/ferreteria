// Putting a draft together (CU-12, RF-CO-05, RF-CO-01, RF-LP-16), against the real server: its lines priced with the
// list and its offers, its discounts and expected day; only while it is a draft.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { erpaDraft, ids, postNew, ordersApp, postSend } from "./orderFixtures";

const line = { productId: ids.wrench, quantity: 2, discount: null };

describe("a draft (POST /api/orders/draft)", () => {
  it("CU-12: its lines in their order, at the list's price or the offer's in force (RF-LP-16)", async () => {
    const draft = await erpaDraft(await ordersApp());
    expect(draft).toMatchObject({ discount: 10, expectedOn: "2026-12-19" });
    expect(draft.lines).toEqual([
      {
        productId: ids.wrench,
        name: 'Llave ajustable profesional 6" serie 700 Cr-V',
        code: "LLV AJ P6",
        photoUrl: null,
        icon: null,
        listPrice: 9420.1,
        listIncludesVat: false,
        vatRate: 21,
        offer: null,
        quantity: 6,
        discounts: null,
        discount: null,
        received: null,
      },
      expect.objectContaining({
        productId: ids.superglue,
        listPrice: 7250.4,
        offer: { price: 6500, until: "20/12" },
        quantity: 12,
        discount: 15,
      }),
    ]);
  });

  it("RF-LP-16: an offer already expired is not taken", async () => {
    const draft = await erpaDraft(await ordersApp(), {
      lines: [{ productId: ids.tape, quantity: 1, discount: null }],
    });
    expect(draft.lines[0]).toMatchObject({ listPrice: 2150.75, offer: null });
  });

  it("CU-12: «Deshacer» sends what it held before, lines included", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    const back = await erpaDraft(app, { orderId: id, discount: 0, expectedOn: null, lines: [] });
    expect(back).toMatchObject({ id, discount: 0, expectedOn: null, lines: [] });
  });

  it("RF-CO-08: a provisional product read without a price is ordered at 0 until a list brings it", async () => {
    const app = await ordersApp();
    await app.db.updateTable("product").set({ list_price_e4: null }).where("id", "=", ids.tape).execute();
    const draft = await erpaDraft(app, { lines: [{ productId: ids.tape, quantity: 1, discount: null }] });
    expect(draft.lines[0]?.listPrice).toBe(0);
  });

  it("CU-12: a product of another supplier answers 404 and changes nothing", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    const lines = [line, { productId: ids.cable, quantity: 1, discount: null }];
    const response = await app.request(
      "/api/orders/draft",
      postJson({ orderId: id, discount: 5, expectedOn: null, lines }),
    );
    expect(response.status).toBe(404);
    expect((await postNew(app, "ERPA")).lines).toHaveLength(2);
  });

  it("CU-12: an order that does not exist answers 404", async () => {
    const app = await ordersApp();
    const body = { orderId: "P-0099", discount: 0, expectedOn: null, lines: [] };
    expect((await app.request("/api/orders/draft", postJson(body))).status).toBe(404);
  });

  it("CU-12: once sent it no longer changes: 409", async () => {
    const app = await ordersApp();
    const { id } = await erpaDraft(app);
    await postSend(app, id);
    const body = { orderId: id, discount: 0, expectedOn: null, lines: [line] };
    expect((await app.request("/api/orders/draft", postJson(body))).status).toBe(409);
  });

  it.each([
    ["an order id that is not P-number", { orderId: "45" }],
    ["a discount over 100 %", { discount: 101 }],
    ["a quantity of 0", { lines: [{ ...line, quantity: 0 }] }],
    ["a day that is not a day", { expectedOn: "mañana" }],
    ["the same product twice (RF-CO-05: one line each)", { lines: [line, line] }],
  ])("CU-12: %s is rejected with 400", async (_, change) => {
    const app = await ordersApp();
    const body = { orderId: "P-0001", discount: 0, expectedOn: null, lines: [line], ...change };
    await postNew(app, "ERPA");
    expect((await app.request("/api/orders/draft", postJson(body))).status).toBe(400);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is done once", async () => {
    const app = await ordersApp();
    const { id } = await postNew(app, "ERPA");
    const key = { "Idempotency-Key": "draft-1" };
    const body = { orderId: id, discount: 5, expectedOn: null, lines: [line] };
    await app.request("/api/orders/draft", postJson(body, key));
    await erpaDraft(app, { lines: [] });
    await app.request("/api/orders/draft", postJson(body, key));
    expect((await postNew(app, "ERPA")).lines).toEqual([]);
  });
});

// What Pedidos and an order show, against the real server (CU-12, RF-CO-06, RF-IN-07, RF-LP-16).
import { describe, expect, it } from "vitest";
import { erpaDraft, ids, postNew, orderData, ordersApp, ordersData } from "./orderFixtures";

describe("Pedidos (GET /api/orders/orders)", () => {
  it("CU-12: the business day, when an order is late (Administración) and every supplier", async () => {
    expect((await ordersData(await ordersApp())).settings).toEqual({
      today: "2026-12-16",
      lateDays: 2,
      suppliers: ["3GE", "ERPA", "IXNOVA"],
    });
  });

  it("RF-IN-07: the counted products under their minimum, by supplier, the ones out of stock first", async () => {
    expect((await ordersData(await ordersApp())).suggestions).toEqual([
      {
        supplier: "3GE",
        products: [
          {
            productId: ids.cable,
            name: "Cable unipolar 2,5 mm² celeste",
            missing: 14.5,
            unit: "m",
            listPrice: 890,
            listIncludesVat: false,
            vatRate: 21,
            isOut: false,
          },
        ],
      },
      {
        supplier: "ERPA",
        products: [
          {
            productId: ids.superglue,
            name: "Adhesivo de contacto Suprabond transparente 100 ml",
            missing: 12,
            unit: null,
            listPrice: 7250.4,
            listIncludesVat: false,
            vatRate: 21,
            isOut: true,
          },
          {
            productId: ids.wrench,
            name: 'Llave ajustable profesional 6" serie 700 Cr-V',
            missing: 3,
            unit: null,
            listPrice: 9420.1,
            listIncludesVat: false,
            vatRate: 21,
            isOut: false,
          },
        ],
      },
    ]);
  });

  it("RF-IN-07: a product already in an open order is not suggested again", async () => {
    const app = await ordersApp();
    await erpaDraft(app);
    expect((await ordersData(app)).suggestions.map(({ supplier }) => supplier)).toEqual(["3GE"]);
  });

  it("RF-CO-08: a provisional product without a price yet is suggested at 0", async () => {
    const app = await ordersApp();
    await app.db.updateTable("product").set({ list_price_e4: null }).where("id", "=", ids.cable).execute();
    expect((await ordersData(app)).suggestions[0]?.products[0]?.listPrice).toBe(0);
  });

  it("CU-12: the orders, newest first", async () => {
    const app = await ordersApp();
    expect((await ordersData(app)).orders).toEqual([]);
    await erpaDraft(app);
    await postNew(app, "3GE");
    expect((await ordersData(app)).orders.map((order) => order.id)).toEqual(["P-0002", "P-0001"]);
  });
});

describe("an order (GET /api/orders/order/:id)", () => {
  it("CU-12: the order, its supplier's suggested products and the offers in force of its list (RF-LP-16)", async () => {
    const app = await ordersApp();
    const draft = await erpaDraft(app, { lines: [{ productId: ids.wrench, quantity: 6, discount: null }] });
    const data = await orderData(app, draft.id);
    expect(data?.order).toEqual(draft);
    expect(data?.suggestions.map(({ productId }) => productId)).toEqual([ids.superglue]);
    expect(data?.offers).toEqual({ [ids.superglue]: { price: 6500, until: "20/12" } });
  });

  it.each(["P-9999", "45", "P-"])("CU-12: there is no order %s: null", async (id) => {
    expect(await orderData(await ordersApp(), id)).toBeNull();
  });
});

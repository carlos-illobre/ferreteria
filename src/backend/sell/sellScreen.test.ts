// What Vender opens with against the real server (CU-09, CU-07, RF-VE-03, RF-VE-04, RF-PR-02, RF-PR-05,
// RF-PR-07, RF-PR-08, RF-PR-10, RF-PR-11, RF-VE-07).
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { SellScreenData } from "@shared/sell/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { addCustomers, addOrder, customerIds, ids, line, sale } from "./sellFixtures";

const screen = async ({ request }: TestApp): Promise<SellScreenData> =>
  (await (await request("/api/sell/sell")).json()) as SellScreenData;

describe("the screen of Vender", () => {
  it("RF-CF-04: with nothing changed in Administración, the initial values price the sale", async () => {
    const data = await screen(await seededApp());
    expect(data.settings).toEqual({
      markups: [300, 200, 100, 50, 25],
      roundMultiple: 1000,
      manualPriceThreshold: 30,
      unitSteps: { m: 0.5, kg: 0.1, l: 0.5 },
      supplierDiscounts: {},
    });
    expect(data.paymentMethods).toEqual([
      { id: "cash", name: "Efectivo", surcharge: 0 },
      { id: "mp", name: "Mercado Pago", surcharge: 0 },
      { id: "transfer", name: "Transferencia", surcharge: 0 },
      { id: "debit", name: "Débito", surcharge: 0 },
      { id: "credit", name: "Crédito", surcharge: 10 },
      { id: "account", name: "Cuenta corriente", surcharge: 0 },
    ]);
    expect(data).toMatchObject({ customers: [], manualPrices: {} });
  });

  it("RF-PR-11, RF-PR-07: what Administración changed is what the screen uses", async () => {
    const app = await seededApp();
    await app.request("/api/admin/params", postJson({ values: { pay0: -5, round: 500, pcts0: 350 } }));
    const data = await screen(app);
    expect(data.paymentMethods[0]).toEqual({ id: "cash", name: "Efectivo", surcharge: -5 });
    expect(data.settings).toMatchObject({ roundMultiple: 500, markups: [350, 200, 100, 50, 25] });
  });

  it("RF-VE-03, RF-VE-04: the customers by name; a blocked one no longer buys on account", async () => {
    const app = await seededApp();
    await addCustomers(app);
    expect((await screen(app)).customers).toEqual([
      {
        id: customerIds.plain,
        name: "Constructora Los Álamos",
        invoiceType: "A",
        canUseAccount: false,
        debt: null,
      },
      {
        id: customerIds.blocked,
        name: "Metalúrgica Sur",
        invoiceType: "A",
        canUseAccount: false,
        debt: null,
      },
      { id: customerIds.account, name: "Plomería Ruiz", invoiceType: "B", canUseAccount: true, debt: null },
    ]);
  });

  it("RF-PR-08: each supplier's discount is the one of its last order sent", async () => {
    const app = await seededApp();
    await addOrder(app, { number: 1, status: "sent", discountE2: 1500, sentDay: "2026-12-10" });
    await addOrder(app, { number: 2, status: "sent", discountE2: 1000, sentDay: "2026-12-01" });
    await addOrder(app, { number: 3, status: "draft", discountE2: 3000, sentDay: null });
    expect((await screen(app)).settings.supplierDiscounts).toEqual({ ERPA: 15 });
  });

  it("RF-PR-05, RF-PR-10: each product's last manual price, when and by whom", async () => {
    const app = await seededApp();
    await app.request("/api/sell/charge", postJson(sale([line(ids.wrench, { manualPrice: 16_000 })])));
    app.setNow("2026-12-17T13:00:00.000Z");
    await app.request("/api/sell/charge", postJson(sale([line(ids.wrench, { manualPrice: 17_000 })])));
    expect((await screen(app)).manualPrices).toEqual({
      [ids.wrench]: { price: 17_000, date: "17/12", by: "user@example.com" },
    });
  });

  it("RF-PR-02: a product sold keeps its markup for the next sale, in the device's catalog", async () => {
    const app = await seededApp();
    await app.request("/api/sell/charge", postJson(sale([line(ids.wrench, { markup: 100 })])));
    const changes = (await (await app.request("/api/catalog/changes?since=1")).json()) as {
      rows: { id: string; lastMarkup: number | null; stock: number | null }[];
    };
    expect(changes.rows).toEqual([expect.objectContaining({ id: ids.wrench, lastMarkup: 100, stock: 2 })]);
  });
});

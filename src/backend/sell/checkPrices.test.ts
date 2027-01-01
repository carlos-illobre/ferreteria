// Checking the prices before charging against the real server (RF-PR-13, RF-PR-08, ADR-0029 §6): it says which
// products the device priced with old data and writes nothing.
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { ChargeLine } from "@shared/sell/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { addOrder, ids, line } from "./sellFixtures";

const check = async (app: TestApp, lines: ChargeLine[] | unknown): Promise<Response> =>
  app.request("/api/sell/checkPrices", postJson({ lines }));
const newPrices = async (app: TestApp, lines: ChargeLine[]): Promise<unknown> => {
  const response = await check(app, lines);
  expect(response.status).toBe(200);
  return ((await response.json()) as { newPrices: unknown }).newPrices;
};
const raiseWrench = ({ db }: TestApp) =>
  db.updateTable("product").set({ list_price_e4: 99_850_000 }).where("id", "=", ids.wrench).execute();

describe("checking the prices", () => {
  it("RF-PR-13: with the prices the server has, nothing changed and nothing is written", async () => {
    const app = await seededApp();
    expect(await newPrices(app, [line(ids.wrench), line(ids.cable, { quantity: 2.5 })])).toEqual([]);
    expect(await app.db.selectFrom("sale").select("id").execute()).toEqual([]);
  });

  it("RF-PR-13: a list price raised meanwhile comes back with what prices it, once per product", async () => {
    const app = await seededApp();
    await raiseWrench(app);
    expect(
      await newPrices(app, [line(ids.wrench), line(ids.cable), line(ids.wrench, { markup: 100 })]),
    ).toEqual([
      { id: ids.wrench, listPrice: 9985, listIncludesVat: false, vatRate: 21, lastOrderDiscount: null },
    ]);
  });

  it("RF-PR-13 RF-PR-16: the general VAT rate changed meanwhile: the line comes back with the new one", async () => {
    const app = await seededApp();
    await app.request("/api/admin/params", postJson({ values: { vat: 10.5 } }));
    expect(await newPrices(app, [line(ids.wrench), line(ids.silicone)])).toEqual([
      expect.objectContaining({ id: ids.wrench, vatRate: 10.5 }),
    ]);
  });

  it("RF-PR-13: a line with a price by hand does not change", async () => {
    const app = await seededApp();
    await raiseWrench(app);
    expect(await newPrices(app, [line(ids.wrench, { manualPrice: 17_000 })])).toEqual([]);
  });

  it("RF-PR-08: the discount of the last order sent counts; a draft does not", async () => {
    const app = await seededApp();
    await addOrder(app, { number: 1, status: "sent", discountE2: 1000, sentDay: "2026-12-01" });
    await addOrder(app, { number: 2, status: "sent", discountE2: 1500, sentDay: "2026-12-10" });
    await addOrder(app, { number: 3, status: "draft", discountE2: 3000, sentDay: null });
    expect(await newPrices(app, [line(ids.wrench, { lastOrderDiscount: 15 })])).toEqual([]);
    expect(await newPrices(app, [line(ids.wrench)])).toEqual([
      expect.objectContaining({ id: ids.wrench, lastOrderDiscount: 15 }),
    ]);
  });

  it("RF-PR-08: the supplier's discount applied with one tap prices the line", async () => {
    const app = await seededApp();
    expect(await newPrices(app, [line(ids.wrench, { supplierDiscount: 10 })])).toEqual([]);
  });

  it.each([
    {
      what: "a product that does not exist",
      lines: () => [line("nothing")],
      status: 404,
      code: "product_not_found",
    },
    {
      what: "a line without markup nor price",
      lines: () => [line(ids.wrench, { markup: null })],
      status: 400,
      code: "line_without_price",
    },
    { what: "no lines", lines: () => [], status: 400, code: "invalid_body" },
  ])("CU-09: $what is refused", async ({ lines, status, code }) => {
    const app = await seededApp();
    const response = await check(app, lines());
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ code });
  });

  it("RF-VE-06: a product with a symbolic price is not for sale", async () => {
    const app = await seededApp();
    await app.db.updateTable("product").set({ status: "notForSale" }).where("id", "=", ids.screw).execute();
    const response = await check(app, [line(ids.screw)]);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "not_for_sale" });
  });

  it("RF-PR-08: a provisional product read without a price is priced from 0 until it has one", async () => {
    const app = await seededApp();
    await app.db.updateTable("product").set({ list_price_e4: null }).where("id", "=", ids.screw).execute();
    expect(await newPrices(app, [line(ids.screw, { unitPrice: 0 })])).toEqual([]);
  });
});

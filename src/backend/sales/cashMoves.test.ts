// RF-VE-09, RF-VE-08, RF-CC-03: money moves in the cash of the day it really moves, by its means, and a close already
// recorded stays as it was.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { expectedWith, soldTotal } from "@shared/sales/cashTotals";
import { addCustomers, addSale, customerIds, ids, testSales, type SalesApp } from "./salesFixtures";

const DAY = "2026-12-16";
const NEXT = "2026-12-17";
const nextDay = "2026-12-17T15:00:00.000Z";

const shop = async (): Promise<SalesApp> => {
  const app = await testSales();
  await app.post("open", { day: DAY, time: "08:30", change: 0 });
  await addSale(app, { id: "s1", total: 8000, lines: [[ids.tape, 4, 2000]] });
  await addSale(app, { id: "s2", total: 3000, paymentMethod: "mp", lines: [[ids.tape, 1, 3000]] });
  return app;
};
const cashOf = async (app: SalesApp, day: string) => {
  const shown = await app.day(day);
  return [expectedWith(shown, "cash", 0), expectedWith(shown, "mp", 0)];
};
const giveBack = (app: SalesApp, quantity: number) =>
  app.post("return", { saleId: "s1", reason: "x", lines: [{ lineId: "s1-0", quantity }] });

describe("a paid sale given back", () => {
  it("RF-VE-09: the same day, its cash loses it", async () => {
    const app = await shop();
    await giveBack(app, 1);
    expect(await cashOf(app, DAY)).toEqual([6000, 3000]);
    await app.post("void", { saleId: "s1", reason: "x" });
    expect(await cashOf(app, DAY)).toEqual([0, 3000]);
    expect((await app.day(DAY)).moves).toEqual({ paid: [], givenBack: [] });
  });

  it("RF-VE-09: a later day, it leaves the cash of that day by its means; the sale's day keeps it", async () => {
    const app = await shop();
    await giveBack(app, 1);
    app.setNow(nextDay);
    await giveBack(app, 1);
    await app.post("void", { saleId: "s1", reason: "x" });
    await app.post("void", { saleId: "s2", reason: "x" });
    // $ 2.000 that day; $ 2.000 and the $ 4.000 left, the next.
    expect(await cashOf(app, DAY)).toEqual([6000, 3000]);
    const { moves } = await app.day(NEXT);
    expect(moves.givenBack).toEqual([
      { paymentMethod: "cash", amount: 6000 },
      { paymentMethod: "mp", amount: 3000 },
    ]);
    // RF-VE-12: what the day sold keeps its rule: a voided sale is not sold.
    const { sales } = await app.day(DAY);
    expect(soldTotal(sales)).toBe(0);
    expect(sales[0]?.voidNote).toMatch(/^Anulada el 17\/12 a las 12:00\. /);
  });

  it("ADR-0023 §5: the day is Argentina's: voided at 23:30, the same day; at 00:30, the next", async () => {
    const app = await shop();
    app.setNow("2026-12-17T02:30:00.000Z");
    await app.post("void", { saleId: "s1", reason: "x" });
    app.setNow("2026-12-17T03:30:00.000Z");
    await app.post("void", { saleId: "s2", reason: "x" });
    expect(await cashOf(app, DAY)).toEqual([0, 3000]);
    expect((await app.day(NEXT)).moves.givenBack).toEqual([{ paymentMethod: "mp", amount: 3000 }]);
  });

  it("RF-VE-09: the close of the sale's day stays as it was, and the next one expects less", async () => {
    const app = await shop();
    const counted = (cash: number, mp: number) => [
      { paymentMethod: "cash", amount: cash },
      { paymentMethod: "mp", amount: mp },
    ];
    await app.post("close", { day: DAY, counted: counted(8000, 3000) });
    app.setNow(nextDay);
    await app.post("open", { day: NEXT, time: "08:30", change: 10_000 });
    await app.post("void", { saleId: "s1", reason: "x" });
    expect((await app.day(DAY)).close?.differences).toEqual([]);
    expect(await cashOf(app, DAY)).toEqual([8000, 3000]);
    const closed = await app.post("close", { day: NEXT, counted: counted(2000, 0) });
    expect(await closed.json()).toMatchObject({ differences: [] });
  });

  it("CU-25: one made without internet that arrived after the close, voided later, still arrived", async () => {
    const app = await shop();
    app.setNow("2026-12-16T21:00:00.000Z");
    await app.post("close", { day: DAY, counted: [] });
    await addSale(app, { id: "s3", total: 5000, lines: [[ids.tape, 1, 5000]] });
    await app.db.updateTable("sale").set({ created_at: nextDay }).where("id", "=", "s3").execute();
    app.setNow(nextDay);
    await app.post("void", { saleId: "s3", reason: "x" });
    expect((await app.day(DAY)).close?.late).toEqual({
      count: 1,
      amounts: [{ paymentMethod: "cash", amount: 5000 }],
    });
    expect((await app.day(NEXT)).moves.givenBack).toEqual([{ paymentMethod: "cash", amount: 5000 }]);
  });
});

describe("an account", () => {
  it("RF-CC-03: what is paid enters the cash of the day it is charged; the sale, never; what is given back, that day", async () => {
    const app = await shop();
    await addCustomers(app);
    const customerId = customerIds.account;
    const lines: [string, number, number][] = [[ids.tape, 1, 5000]];
    await addSale(app, { id: "s3", total: 5000, paymentMethod: "account", customerId, lines });
    const today = await app.day(DAY);
    expect([expectedWith(today, "cash", 0), expectedWith(today, "mp", 0)]).toEqual([8000, 3000]);
    app.setNow(nextDay);
    const charge = { customerId, amount: 100, method: "mp" };
    expect((await app.request("/api/customers/charge", postJson(charge))).status).toBe(200);
    expect((await app.day(NEXT)).moves.paid).toEqual([{ paymentMethod: "mp", amount: 100 }]);
    app.setNow("2026-12-18T15:00:00.000Z");
    const moneyBack = [{ method: "mp", amount: 100 }];
    expect((await app.post("void", { saleId: "s3", reason: "x", moneyBack })).status).toBe(200);
    // Of the account sale itself no money is given back: only what was paid of it.
    expect((await app.day("2026-12-18")).moves).toEqual({
      paid: [],
      givenBack: [{ paymentMethod: "mp", amount: 100 }],
    });
    expect(await cashOf(app, NEXT)).toEqual([0, 100]);
  });
});

// RF-VE-08, RF-CC-04, RF-CC-05: part of a purchase on account the customer paid, in whole or in part, comes back: what was
// paid above what the customer keeps is given back; and what the window says before confirming.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import type { AccountPaid } from "@shared/sales/types";
import { debtShop, type DebtShop } from "./debtShopFixtures";
import { ids, line } from "./sellFixtures";

// The wrench by hand at $ 12.000 each; its list that day is $ 9.420,10.
const wrench = (quantity: number) => ({ productId: ids.wrench, quantity, price: 12_000 });
const raise = (shop: DebtShop, by: number) =>
  shop.importList({ productId: ids.wrench, price: 9420.1 * by, at: "2026-12-16T15:30:00.000Z" });

describe("returning part of a purchase on account already paid", () => {
  it("RF-VE-08: paid in part, what was paid above what is kept, from the newest payment first", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(2));
    await shop.pay(10_000, "transfer");
    shop.app.setNow("2026-12-16T16:00:00.000Z");
    await shop.pay(8000, "cash");
    await shop.bringBack(saleId, 0, 1);
    expect([await shop.debt(), await shop.kept()]).toEqual([0, { cash: 2000, mp: 0, transfer: 10_000 }]);
    // Settled: a new list brings nothing back, and the other wrench gives back the rest.
    await raise(shop, 2);
    expect(await shop.debt()).toBe(0);
    await shop.bringBack(saleId, 0, 1);
    expect(await shop.kept()).toEqual({ cash: 0, mp: 0, transfer: 0 });
  });

  it("RF-VE-08, RF-CC-04: paid in part and the price rose: what is kept counts at today's price", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(2));
    await shop.pay(20_000);
    await raise(shop, 1.5);
    await shop.bringBack(saleId, 0, 1);
    expect([await shop.debt(), (await shop.kept()).cash]).toEqual([0, 18_000]);
  });

  it("RF-VE-08, RF-CC-05: paid whole and the price rose: its share of what was paid", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(2));
    await shop.pay(24_000);
    await raise(shop, 3);
    await shop.bringBack(saleId, 0, 1);
    expect([await shop.debt(), (await shop.kept()).cash]).toEqual([0, 12_000]);
  });

  it("RF-VE-08, RF-PR-08: the supplier's discount the sale kept counts for what is kept", async () => {
    const shop = await debtShop();
    await shop.order(ids.superglue, 10);
    const today = 9420.1 * 0.9 * 1.21 * 1.5;
    const saleId = await shop.buy([
      { ...line(ids.wrench, { quantity: 2, markup: 50, supplierDiscount: 10 }), unitPrice: today },
    ]);
    await shop.pay(20_000);
    await shop.order(ids.wrench, 40);
    await shop.bringBack(saleId, 0, 1);
    expect((await shop.kept()).cash).toBeCloseTo(today, 1);
    expect(await shop.debt()).toBe(0);
  });

  it("RF-VE-08, RF-CC-04: a price that rose since the window said it: nothing comes back", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(2));
    await shop.pay(20_000);
    const { id } = await shop.app.db
      .selectFrom("sale_line")
      .select("id")
      .where("sale_id", "=", saleId)
      .executeTakeFirstOrThrow();
    await raise(shop, 1.5);
    const back = { saleId, reason: "x", lines: [{ lineId: id, quantity: 1 }] };
    const told = [{ method: "cash", amount: 8000 }];
    const response = await shop.app.request("/api/sales/return", postJson({ ...back, moneyBack: told }));
    expect([response.status, (await shop.kept()).cash, await shop.debt()]).toEqual([409, 20_000, 16_000]);
  });

  it("RF-VE-08: another purchase owed stays as it was", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(2), "2026-12-14");
    await shop.pay(24_000);
    await shop.buyOnPaper(wrench(1));
    await shop.bringBack(saleId, 0, 1);
    expect([await shop.debt(), (await shop.kept()).cash]).toEqual([12_000, 12_000]);
  });
});

describe("what is said before confirming (GET /api/sales/accountPaid)", () => {
  const ask = (shop: DebtShop, saleId: string) => shop.app.request(`/api/sales/accountPaid?saleId=${saleId}`);
  const paidOf = async (shop: DebtShop, saleId: string) =>
    (await (await ask(shop, saleId)).json()) as AccountPaid;

  it("RF-VE-08: what was paid, the newest first, and what each unit kept counts for", async () => {
    const shop = await debtShop();
    const saleId = await shop.buyOnPaper(wrench(2));
    await shop.pay(5000, "cash");
    shop.app.setNow("2026-12-16T16:00:00.000Z");
    await shop.pay(7000, "mp");
    await raise(shop, 1.5);
    const { payments, worth } = await paidOf(shop, saleId);
    expect(payments).toMatchObject([
      { method: "mp", amount: 7000 },
      { method: "cash", amount: 5000 },
    ]);
    expect(Object.values(worth)).toEqual([expect.closeTo(18_000, 1)]);
  });

  it("RF-VE-08: nothing paid, no such sale or none named: nothing", async () => {
    const shop = await debtShop();
    const nothing = { payments: [], worth: {} };
    expect(await paidOf(shop, await shop.buyOnPaper(wrench(1)))).toEqual(nothing);
    expect(await paidOf(shop, "nope")).toEqual(nothing);
    expect(await (await shop.app.request("/api/sales/accountPaid")).json()).toEqual(nothing);
  });
});

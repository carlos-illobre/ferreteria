// RF-VE-05, RF-CC-04, RF-SC-15, ADR-0039 §2: what is owed of a sale written after the day it was made, from the notebook or
// without internet: its cost is the one of its day, with the discount and the VAT its list had.
import { describe, expect, it } from "vitest";
import { debtShop } from "./debtShopFixtures";
import { ids, line } from "./sellFixtures";

const wrench = { productId: ids.wrench, quantity: 1, price: 12_000 };
const list = 9420.1;
const byHand = line(ids.wrench, { manualPrice: 12_000 });

describe("a paper sale on account", () => {
  it.each([
    ["no order before, one at 10 %", null, 10],
    ["one at 10 % before, one at 0 %", 10, 0],
  ])("RF-CC-04: %s after it: it owes the same", async (_, before, after) => {
    const shop = await debtShop();
    if (before !== null) await shop.order(ids.wrench, before);
    await shop.buyOnPaper(wrench);
    await shop.order(ids.wrench, after);
    expect(await shop.debt()).toBe(12_000);
  });

  it("RF-CC-04, ADR-0039 §2: a list that came between its day and today raises what it owes", async () => {
    const shop = await debtShop();
    const at = "2026-12-15T15:00:00.000Z";
    await shop.importList({ productId: ids.wrench, price: list * 1.5, at });
    await shop.buyOnPaper(wrench, "2026-12-14");
    expect(await shop.debt()).toBe(18_000);
  });

  it("ADR-0039 §2: the list of its own day is the one of its cost", async () => {
    const shop = await debtShop();
    await shop.importList({ productId: ids.wrench, price: list * 1.5, at: "2026-12-15T15:00:00.000Z" });
    await shop.buyOnPaper(wrench, "2026-12-15");
    expect(await shop.debt()).toBe(12_000);
  });
});

describe("a new list that also changes whether its prices include VAT", () => {
  const before = "2026-12-14T15:00:00.000Z";
  const between = "2026-12-16T15:30:00.000Z";
  const madeAt = "2026-12-16T15:00:00.000Z";
  const arrival = "2026-12-16T16:00:00.000Z";

  it.each([
    { name: "the same cost, now with VAT", price: list * 1.21, isWithVat: true, owed: 12_000 },
    { name: "the same number, now with VAT", price: list, isWithVat: true, owed: 12_000 / 1.21 },
    { name: "half more, without VAT as before", price: list * 1.5, isWithVat: false, owed: 18_000 },
  ])("RF-CC-04, RF-LP-06: $name, before the sale arrives", async ({ price, isWithVat, owed }) => {
    const shop = await debtShop();
    await shop.importList({ productId: ids.wrench, price: list, at: before });
    await shop.importList({ productId: ids.wrench, price, at: between, isWithVat });
    shop.app.setNow(arrival);
    await shop.buyOffline(byHand, madeAt);
    expect(await shop.debt()).toBe(Math.round(owed));
  });

  it("RF-LP-07: a product no longer in the lists keeps the VAT of its last price", async () => {
    const shop = await debtShop();
    await shop.importList({ productId: ids.superglue, price: 7250.4, at: before, isWithVat: true });
    await shop.app.db
      .updateTable("product")
      .set({ status: "discontinued" })
      .where("id", "=", ids.wrench)
      .execute();
    shop.app.setNow(arrival);
    await shop.buyOffline(byHand, madeAt);
    expect(await shop.debt()).toBe(12_000);
  });
});

it("RF-VE-08: less than a thousandth of a unit does not come back", async () => {
  const shop = await debtShop();
  const saleId = await shop.buy([byHand]);
  expect((await shop.bringBack(saleId, 0, 0.0004)).status).toBe(400);
  expect(await shop.app.db.selectFrom("sale_return").select("id").execute()).toEqual([]);
  expect((await shop.bringBack(saleId, 0, 0.001)).status).toBe(200);
});

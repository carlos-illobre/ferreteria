// RF-AN-02 RF-AN-03 RF-VE-05 RF-SC-15 ADR-0039 §2: a sale written late has the cost it would have had written on its day, also with an invoice's
// price in force then; and it is not said to be under a cost that came after it.
import { describe, expect, it } from "vitest";
import { debtShop, type DebtShop } from "./debtShopFixtures";
import { anomalies } from "./offlineSaleFixtures";
import { keepInvoice } from "./invoiceKeptFixtures";
import { ids, line } from "./sellFixtures";

const list = 9420.1;
const wrench = { productId: ids.wrench, quantity: 1, price: 12_000 };

const costs = ({ app }: DebtShop) =>
  app.db.selectFrom("sale_line").select(["unit_cost_e4", "cost_discount_e2"]).orderBy("id").execute();
describe("a late sale and the invoice's price in force on its day", () => {
  const bought = async (): Promise<DebtShop> => {
    const shop = await debtShop();
    await keepInvoice(shop, list / 2, "2026-12-10T12:00:00.000Z");
    await shop.buyOnPaper(wrench, "2026-12-14");
    return shop;
  };
  const expectSame = async (shop: DebtShop): Promise<void> => {
    await shop.buyOnPaper(wrench, "2026-12-14");
    const [onTime, late] = await costs(shop);
    expect(onTime?.cost_discount_e2).toBe(5000);
    expect(late).toEqual(onTime);
  };

  it("RF-VE-05: it counts, also when a list came after", async () => {
    const shop = await bought();
    await shop.importList({ productId: ids.wrench, price: list * 2, at: "2026-12-15T15:00:00.000Z" });
    await expectSame(shop);
  });

  it("RF-VE-05: and when other invoices' prices took its place", async () => {
    const shop = await bought();
    await keepInvoice(shop, list / 1.5, "2026-12-15T12:00:00.000Z");
    await keepInvoice(shop, list / 1.2, "2026-12-15T13:00:00.000Z");
    await expectSame(shop);
  });

  it("RF-VE-05: and after both", async () => {
    const shop = await bought();
    await shop.importList({ productId: ids.wrench, price: list * 2, at: "2026-12-15T15:00:00.000Z" });
    await keepInvoice(shop, list, "2026-12-15T16:00:00.000Z");
    await expectSame(shop);
  });
});

it("RF-AN-03: sold well over what it cost, a list that doubles it after does not say it was sold under cost", async () => {
  const shop = await debtShop();
  await shop.importList({ productId: ids.wrench, price: list * 2, at: "2026-12-16T15:30:00.000Z" });
  shop.app.setNow("2026-12-16T18:00:00.000Z");
  await shop.buyOffline(line(ids.wrench, { manualPrice: 17_000 }), "2026-12-16T15:00:00.000Z");
  expect((await costs(shop))[0]?.unit_cost_e4).toBe(Math.round(list * 1.21 * 10_000));
  expect((await anomalies(shop.app)).filter(({ type }) => type === "belowCost")).toEqual([]);
});

it("RF-AN-03: under the cost of its day it is, though a list lowered it after", async () => {
  const shop = await debtShop();
  await shop.importList({ productId: ids.wrench, price: list / 4, at: "2026-12-16T15:30:00.000Z" });
  shop.app.setNow("2026-12-16T18:00:00.000Z");
  await shop.buyOffline(line(ids.wrench, { manualPrice: 4000 }), "2026-12-16T15:00:00.000Z");
  expect((await anomalies(shop.app)).filter(({ type }) => type === "belowCost")).toHaveLength(1);
});

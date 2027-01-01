// RF-CO-05, RF-PR-08, ADR-0039 §2: an order's discounts corrected after it was sent: what was sold keeps its cost, and what
// is recorded from then on takes the corrected one; an invoice's price kept the same day, or later, still rules.
import { expect, it } from "vitest";
import { lastOrderDiscounts } from "@backend/app/lastOrderDiscounts";
import { postJson } from "@backend/app/postJson";
import { addOrder, ids, line } from "./sellFixtures";
import { debtShop, type DebtShop } from "./debtShopFixtures";
import { keepInvoice } from "./invoiceKeptFixtures";

const shopWithOrder = async (sentDay: string): Promise<DebtShop> => {
  const shop = await debtShop();
  await addOrder(shop.app, { number: 1, status: "sent", discountE2: 1000, sentDay });
  return shop;
};

const correct = async ({ app }: DebtShop, discounts: number[]): Promise<void> => {
  const body = postJson({ orderId: "P-0001", discounts, lines: [] });
  expect((await app.request("/api/orders/discounts", body)).status).toBe(200);
};

const sales = ({ app }: DebtShop) =>
  app.db
    .selectFrom("sale_line")
    .select(["unit_price_e4", "unit_cost_e4", "cost_discount_e2"])
    .orderBy("id")
    .execute();

const discountNow = async ({ app }: DebtShop): Promise<number | undefined> =>
  (await lastOrderDiscounts(app.db, [ids.wrench])).get(ids.wrench);

it("RF-CO-05: what was sold does not change; a sale of then written later takes the corrected one", async () => {
  const shop = await shopWithOrder("2026-12-10");
  await shop.buy([line(ids.wrench, { lastOrderDiscount: 10 })]);
  const sold = await sales(shop);
  expect(sold[0]?.cost_discount_e2).toBe(1000);
  await correct(shop, [1000, 500, 300]);
  expect(await sales(shop)).toEqual(sold);
  await shop.buyOnPaper({ productId: ids.wrench, quantity: 1, price: 12_000 }, "2026-12-14");
  expect((await sales(shop)).map(({ cost_discount_e2 }) => cost_discount_e2).sort()).toEqual([1000, 1707]);
});

it.each([["2026-12-10"], ["2026-12-09"]])(
  "RF-AN-02: an invoice's price kept on 10/12 still rules over the order of %s corrected after",
  async (sentDay) => {
    const shop = await shopWithOrder(sentDay);
    await keepInvoice(shop, 9420.1 / 2, "2026-12-10T12:00:00.000Z");
    await correct(shop, [1000, 500, 300]);
    expect(await discountNow(shop)).toBe(5000);
  },
);

it("RF-PR-08: over an invoice's price of before the order, the corrected one rules", async () => {
  const shop = await shopWithOrder("2026-12-11");
  await keepInvoice(shop, 9420.1 / 2, "2026-12-10T12:00:00.000Z");
  await correct(shop, [1000, 500, 300]);
  expect(await discountNow(shop)).toBe(1707);
});

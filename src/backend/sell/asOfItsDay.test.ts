// ADR-0039 §2: whatever came after (lists with and without VAT, orders, invoices' prices kept and replaced), what a product cost at an
// instant, read later, is what an ordinary sale of that instant stored. Stories of 60 steps, with fixed seeds.
import { expect, it } from "vitest";
import { listAt } from "@backend/app/listAt";
import { sellProducts, type SellProduct } from "@backend/app/sellProducts";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { toE4 } from "@shared/units/toE4";
import { debtShop, type DebtShop } from "./debtShopFixtures";
import { keepInvoice } from "./invoiceKeptFixtures";
import { ids, line } from "./sellFixtures";

type Roll = (n: number) => number;
interface Sold {
  id: string;
  at: Date;
}

const rollFrom = (story: number): Roll => {
  let seed = story * 7919;
  return (n) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor((seed / 2147483648) * n);
  };
};

const prices = [9420.1, 12000.5, 7000];
const steps: ((shop: DebtShop, at: string, roll: Roll) => Promise<unknown>)[] = [
  (shop, at, roll) => {
    const price = prices[roll(3)] as number;
    return shop.importList({ productId: ids.wrench, price, at, isWithVat: roll(2) === 1 });
  },
  async (shop, at, roll) => {
    const { count } = await shop.app.db
      .selectFrom("purchase_order")
      .select((eb) => eb.fn.countAll<number>().as("count"))
      .executeTakeFirstOrThrow();
    if (Number(count) >= 9) return;
    await shop.order(ids.wrench, roll(40));
    const sent = { sent_day: "2026-12-16", created_at: at };
    await shop.app.db
      .updateTable("purchase_order")
      .set(sent)
      .where("number", "=", Number(count) + 1)
      .execute();
  },
  (shop, at, roll) => keepInvoice(shop, 3000 + roll(6000), at),
];

const storyOf = async (shop: DebtShop, roll: Roll): Promise<Sold[]> => {
  const sold: Sold[] = [];
  // Every listed product came in a list.
  await shop.importList({ productId: ids.wrench, price: 9420.1, at: "2026-12-16T15:00:30.000Z" });
  for (let step = 0; step < 60; step += 1) {
    const now = Date.parse("2026-12-16T15:01:00.000Z") + step * 60_000;
    const happens = steps[roll(6)];
    const at = new Date(now + (happens ? 0 : 30_000));
    shop.app.setNow(at.toISOString());
    if (happens) await happens(shop, at.toISOString(), roll);
    else sold.push({ id: await shop.buy([line(ids.wrench, { manualPrice: 20_000 })]), at });
  }
  return sold;
};

it.each([1, 2, 3, 4, 5, 6])(
  "ADR-0039 §2: story %i",
  async (story) => {
    const shop = await debtShop();
    const { db } = shop.app;
    const sold = await storyOf(shop, rollFrom(story));
    const product = (await sellProducts(db, [ids.wrench])).get(ids.wrench) as SellProduct;
    expect(sold.length).toBeGreaterThan(15);
    for (const { id, at } of sold) {
      const stored = await db
        .selectFrom("sale_line")
        .select(["unit_cost_e4", "cost_discount_e2"])
        .where("sale_id", "=", id)
        .executeTakeFirstOrThrow();
      const then = { ...product, ...(await listAt(db, product, at)) };
      const discount = then.lastOrderDiscount ?? 0;
      const cost = toE4(priceFromCost(then, null, discount).withVat);
      expect([cost, Math.round(discount * 100)]).toEqual([stored.unit_cost_e4, stored.cost_discount_e2]);
    }
  },
  30_000,
);

// RF-VE-05, RF-CC-04, RF-SC-15, RF-PR-14, ADR-0039 §2: the cost of a sale written after its day, when what came in between
// is a list that leaves the product out or changes its VAT rate, or another order to its supplier.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { debtShop, type DebtShop } from "./debtShopFixtures";
import { ids, line } from "./sellFixtures";

const list = 9420.1;
const wrench = { productId: ids.wrench, quantity: 1, price: 12_000 };

const lineOf = ({ app }: DebtShop) =>
  app.db.selectFrom("sale_line").select(["unit_cost_e4", "cost_discount_e2"]).executeTakeFirstOrThrow();

describe("a sale written after its day", () => {
  it("DEBT-11 RF-LP-06: of a product that a later list left out, after one that flips its VAT: it owes the same", async () => {
    const shop = await debtShop();
    await shop.importList({ productId: ids.wrench, price: list, at: "2026-12-13T15:00:00.000Z" });
    const flipped = { price: list * 1.21, at: "2026-12-15T15:00:00.000Z", isWithVat: true };
    await shop.importList({ productId: ids.wrench, ...flipped });
    await shop.app.db
      .updateTable("product")
      .set({ status: "discontinued" })
      .where("id", "=", ids.wrench)
      .execute();
    await shop.buyOnPaper(wrench, "2026-12-14");
    expect(await shop.debt()).toBe(12_000);
  });

  it("RF-LP-06: before a list that changed the product's VAT rate, its cost has the rate it had", async () => {
    const shop = await debtShop();
    const { db } = shop.app;
    await shop.importList({ productId: ids.wrench, price: list, at: "2026-12-15T15:00:00.000Z" });
    await db.updateTable("product").set({ vat_rate_e2: 1050 }).where("id", "=", ids.wrench).execute();
    await db
      .insertInto("vat_rate_change")
      .values({ import_id: "import-1", product_id: ids.wrench, before_e2: 2100 })
      .execute();
    await shop.buyOnPaper(wrench, "2026-12-14");
    expect((await lineOf(shop)).unit_cost_e4).toBe(Math.round(list * 1.21 * 10_000));
    // The VAT went down: so does what is owed.
    expect(await shop.debt()).toBe(Math.round((12_000 * 1.105) / 1.21));
  });

  it("RF-PR-16: before the general rate changed in Administración, its cost has the one there was; what was sold keeps its own", async () => {
    const shop = await debtShop();
    await shop.buy([line(ids.wrench, { manualPrice: 12_000 })]);
    const before = await lineOf(shop);
    shop.app.setNow("2026-12-16T15:30:00.000Z");
    await shop.app.request("/api/admin/params", postJson({ values: { vat: 10.5 } }));
    expect(await lineOf(shop)).toEqual(before);
    shop.app.setNow("2026-12-16T16:00:00.000Z");
    await shop.app.db.updateTable("sale_line").set({ unit_cost_e4: 0 }).execute();
    await shop.buyOffline(line(ids.wrench, { manualPrice: 12_000 }), "2026-12-16T15:10:00.000Z");
    await shop.buyOffline(line(ids.wrench, { manualPrice: 12_000 }), "2026-12-16T15:50:00.000Z");
    const costs = await shop.app.db.selectFrom("sale_line").select("unit_cost_e4").execute();
    expect(costs.map(({ unit_cost_e4 }) => unit_cost_e4).sort((a, b) => b - a)).toEqual([
      ...[1.21, 1.105].map((vat) => Math.round(list * vat * 10_000)),
      0,
    ]);
  });

  it.each([
    ["the day after", { sent_day: "2026-12-17", created_at: "2026-12-17T12:00:00.000Z" }],
    ["that same day, later", { sent_day: "2026-12-16", created_at: "2026-12-16T15:30:00.000Z" }],
  ])(
    "RF-PR-14 RF-CC-04: sold without internet with the discount offered; another order sent %s, before it arrives: it keeps the one accepted",
    async (_, later) => {
      const shop = await debtShop();
      const { db } = shop.app;
      await shop.order(ids.wrench, 10);
      await db.updateTable("purchase_order").set({ created_at: "2026-12-01T12:00:00.000Z" }).execute();
      await shop.order(ids.wrench, 30);
      await db.updateTable("purchase_order").set(later).where("discount_e2", "=", 3000).execute();
      shop.app.setNow("2026-12-17T16:00:00.000Z");
      const sold = line(ids.wrench, { manualPrice: 12_000, supplierDiscount: 10 });
      await shop.buyOffline(sold, "2026-12-16T15:00:00.000Z");
      expect((await lineOf(shop)).cost_discount_e2).toBe(1000);
    },
  );

  it("RF-PR-14 RF-VE-05: nor does one from the notebook take the discount of an order sent after its day", async () => {
    const shop = await debtShop();
    await shop.order(ids.wrench, 10);
    await shop.order(ids.wrench, 30);
    await shop.app.db
      .updateTable("purchase_order")
      .set({ sent_day: "2026-12-15" })
      .where("discount_e2", "=", 3000)
      .execute();
    await shop.buyOnPaper(wrench, "2026-12-14");
    expect((await lineOf(shop)).cost_discount_e2).toBe(1000);
  });

  it("RF-AN-02: nor an invoice's price kept after it was sold", async () => {
    const shop = await debtShop();
    await shop.app.db
      .insertInto("invoice_cost")
      .values({
        ...{ product_id: ids.wrench, cost_e4: 80_000_000, list_price_e4: Math.round(list * 10_000) },
        ...{ created_at: "2026-12-16T15:30:00.000Z", day: "2026-12-16" },
      })
      .execute();
    shop.app.setNow("2026-12-16T16:00:00.000Z");
    await shop.buyOffline(line(ids.wrench, { manualPrice: 12_000 }), "2026-12-16T15:00:00.000Z");
    expect((await lineOf(shop)).cost_discount_e2).toBe(0);
  });
});

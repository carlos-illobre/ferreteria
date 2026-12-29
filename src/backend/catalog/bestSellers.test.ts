// RF-VE-14, ADR-0029 §8: the best sellers the devices get with the catalog: only ids, in order, and only when they
// changed.
import { gunzipSync } from "node:zlib";
import { beforeEach, describe, expect, it } from "vitest";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import type { BestSellers, CatalogChanges, FullCatalog } from "@shared/catalog/types";
import { addProvisional, ids, provisionalId, suppliers } from "./catalogFixtures";

let app: TestApp;
let count = 0;
beforeEach(async () => {
  app = await seededApp();
});

// One sale of some products (the test's day is 16/12).
const sell = async (day: string, productIds: string[], voidedAt: string | null = null): Promise<void> => {
  const id = `sold-${(count += 1)}`;
  const at = `${day}T15:00:00.000Z`;
  await app.db
    .insertInto("sale")
    .values({
      id,
      sold_at: at,
      day,
      is_paper: 0,
      payment_method: "cash",
      invoice_type: "B",
      customer_id: null,
      surcharge_e2: 0,
      total_cents: 100,
      voided_at: voidedAt,
      void_reason: voidedAt && "Se arrepintió",
      created_at: at,
    })
    .execute();
  const lines = productIds.map((product_id, position) => ({
    id: `${id}-${position}`,
    sale_id: id,
    position,
    product_id,
    // Many of one in a sale is still one sale.
    quantity_milli: 90_000,
    unit_price_e4: 10_000,
    unit_cost_e4: 5000,
    markup_e2: 10_000,
    is_manual_price: 0 as const,
    supplier_discount_e2: null,
  }));
  await app.db.insertInto("sale_line").values(lines).execute();
};

const changes = async (query = "&sellers="): Promise<CatalogChanges> =>
  (await app.request(`/api/catalog/changes?since=1${query}`)).json() as Promise<CatalogChanges>;
const sellers = async (): Promise<string[] | undefined> => (await changes()).bestSellers?.ids;

describe("RF-VE-14: the best sellers", () => {
  it("by in how many sales each one was, once per sale, and not how much of it", async () => {
    await sell("2026-12-15", [ids.tape, ids.tape, ids.cable]);
    await sell("2026-12-14", [ids.cable]);
    await sell("2026-12-14", [ids.cable, ids.wrench]);
    await sell("2026-12-13", [ids.wrench]);
    expect(await sellers()).toEqual([ids.cable, ids.wrench, ids.tape]);
  });

  it("the 90 days before today, without the voided ones", async () => {
    await sell("2026-12-16", [ids.tape]);
    await sell("2026-09-17", [ids.wrench]);
    await sell("2026-09-16", [ids.cable]);
    await sell("2026-12-10", [ids.superglue], "2026-12-10T16:00:00.000Z");
    expect(await sellers()).toEqual([ids.wrench]);
    app.setNow("2026-12-17T15:00:00.000Z");
    expect(await sellers()).toEqual([ids.tape]);
  });

  it("with the same sales, by name and never by id", async () => {
    await sell("2026-12-15", [ids.wrench, ids.superglue, ids.cable]);
    expect(await sellers()).toEqual([ids.superglue, ids.cable, ids.wrench]);
  });

  it("two suppliers' the same product, by supplier; two alike in everything keep one order", async () => {
    const alike = [ids.cable, ids.tape, ids.superglue];
    await app.db.updateTable("product").set({ search_text: "cinta" }).where("id", "in", alike).execute();
    await app.db
      .updateTable("product")
      .set({ supplier_id: suppliers.erpa })
      .where("id", "in", alike)
      .execute();
    await app.db
      .updateTable("product")
      .set({ supplier_id: suppliers.ixnova })
      .where("id", "=", ids.tape)
      .execute();
    await sell("2026-12-15", alike);
    expect(await sellers()).toEqual([...[ids.cable, ids.superglue].sort(), ids.tape]);
  });

  it("RF-CO-08: what a provisional product sold counts for the one it was linked to", async () => {
    await addProvisional(app);
    await sell("2026-12-15", [provisionalId, ids.wrench]);
    await sell("2026-12-14", [provisionalId]);
    await sell("2026-12-14", [ids.cable]);
    expect(await sellers()).toEqual([provisionalId, ids.cable, ids.wrench]);
    await app.db
      .updateTable("product")
      .set({ linked_product_id: ids.wrench })
      .where("id", "=", provisionalId)
      .execute();
    expect(await sellers()).toEqual([ids.wrench, ids.cable]);
  });
});

describe("RNF-20 `time.server`: the list kept in memory", () => {
  it("a sale of before that comes in late or is voided makes another one, and so does another day", async () => {
    await sell("2026-12-15", [ids.tape]);
    expect(await sellers()).toEqual([ids.tape]);
    await sell("2026-12-14", [ids.cable]);
    await sell("2026-12-13", [ids.cable]);
    expect(await sellers()).toEqual([ids.cable, ids.tape]);
    await app.db
      .updateTable("sale")
      .set({ voided_at: "2026-12-16T15:00:00.000Z", void_reason: "Se arrepintió" })
      .where("day", "<", "2026-12-15")
      .execute();
    expect(await sellers()).toEqual([ids.tape]);
    await sell("2026-12-16", [ids.wrench]);
    await sell("2026-12-16", [ids.wrench]);
    expect(await sellers()).toEqual([ids.tape]);
    app.setNow("2026-12-17T15:00:00.000Z");
    expect(await sellers()).toEqual([ids.wrench, ids.tape]);
  });
});

describe("ADR-0029 §8: how they travel", () => {
  it("only the ids and their mark: no quantity nor amount", async () => {
    await sell("2026-12-15", [ids.tape]);
    const { bestSellers } = await changes();
    expect(bestSellers).toEqual({ mark: expect.any(String), ids: [ids.tape] });
  });

  it("again only when they changed; not to a page of before, which does not ask", async () => {
    const { mark } = (await changes()).bestSellers as BestSellers;
    expect(await changes(`&sellers=${mark}`)).not.toHaveProperty("bestSellers");
    expect(await changes("")).not.toHaveProperty("bestSellers");
    await sell("2026-12-15", [ids.tape]);
    expect((await changes(`&sellers=${mark}`)).bestSellers?.ids).toEqual([ids.tape]);
  });

  it("with the whole catalog, always", async () => {
    await sell("2026-12-15", [ids.tape]);
    const file = await (await app.request("/api/catalog/full")).arrayBuffer();
    const full = JSON.parse(gunzipSync(file).toString()) as FullCatalog;
    expect(full.bestSellers).toEqual((await changes()).bestSellers);
  });
});

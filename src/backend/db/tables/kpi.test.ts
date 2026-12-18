// The kpi_* views (ADR-0024 §1): the RNF-20 indicators derived from the business tables, read from made-up data.
import { describe, expect, it } from "vitest";
import type { Insertable, Kysely } from "kysely";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { Database } from "../schema";
import { seed } from "../seed/common";
import { commonIds } from "../seed/commonIds";

const now = new Date("2026-12-16T15:00:00.000Z");

const seeded = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  await seed(db, now);
  return db;
};

const sale = (id: string, day: string, createdAt: string): Insertable<Database["sale"]> => ({
  id,
  sold_at: createdAt,
  day,
  is_paper: 0,
  payment_method: "cash",
  invoice_type: "B",
  customer_id: null,
  surcharge_e2: 0,
  total_cents: 1000,
  voided_at: null,
  void_reason: null,
  created_at: createdAt,
});

const line = (id: string, saleId: string): Insertable<Database["sale_line"]> => ({
  id,
  sale_id: saleId,
  position: 1,
  product_id: commonIds.products.tape,
  quantity_milli: 1000,
  unit_price_e4: 10_000_000,
  unit_cost_e4: 5_000_000,
  markup_e2: null,
  is_manual_price: 0,
  supplier_discount_e2: null,
});

const reading = (id: string, isCorrected: 0 | 1): Insertable<Database["ai_reading"]> => ({
  id,
  kind: "invoice",
  file_hash: null,
  bytes: 200_000,
  duration_ms: 8000,
  cost_usd_e6: 3000,
  is_corrected: isCorrected,
  created_at: "2026-12-16T15:00:00.000Z",
  day: "2026-12-16",
});

describe("kpi views", () => {
  it("RNF-20 sales.perDay, sales.linesPerSale, activity.byHour: sales and lines by day and by hour", async () => {
    const db = await seeded();
    await db
      .insertInto("sale")
      .values([
        sale("s1", "2026-12-16", "2026-12-16T13:10:00.000Z"),
        sale("s2", "2026-12-16", "2026-12-16T13:40:00.000Z"),
        sale("s3", "2026-12-17", "2026-12-17T12:00:00.000Z"),
      ])
      .execute();
    await db
      .insertInto("sale_line")
      .values([line("l1", "s1"), line("l2", "s1"), line("l3", "s2")])
      .execute();
    expect(await db.selectFrom("kpi_sales_day").selectAll().orderBy("day").execute()).toEqual([
      { day: "2026-12-16", sales: 2, lines: 3 },
      { day: "2026-12-17", sales: 1, lines: 0 },
    ]);
    expect(await db.selectFrom("kpi_sales_hour").selectAll().orderBy("hour").execute()).toEqual([
      { hour: "2026-12-16T13", sales: 2 },
      { hour: "2026-12-17T12", sales: 1 },
    ]);
  });

  it("RNF-20 products.total, suppliers.withList: the products and the suppliers with a list in force", async () => {
    const db = await seeded();
    const sheet = {
      file_kind: "xlsx" as const,
      file_name: "lista.xlsx",
      uploaded_at: now.toISOString(),
      imported_at: null,
      parser_id: null,
    };
    const counts = {
      product_count: 0,
      offer_count: 0,
      parser_requested_at: null,
      parser_request_state: null,
      parser_issue_number: null,
    };
    await db
      .insertInto("supplier_sheet")
      .values([
        {
          ...sheet,
          ...counts,
          id: "h1",
          supplier_id: commonIds.suppliers.erpa,
          file_hash: "a",
          state: "current",
        },
        {
          ...sheet,
          ...counts,
          id: "h2",
          supplier_id: commonIds.suppliers.erpa,
          file_hash: "b",
          state: "current",
        },
        { ...sheet, ...counts, id: "h3", supplier_id: null, file_hash: "c", state: "pending" },
      ])
      .execute();
    expect(await db.selectFrom("kpi_catalog").selectAll().execute()).toEqual([
      { products: 8, suppliers_with_list: 1 },
    ]);
  });

  it("RNF-20 photos.perDay, ai.spendMonth, ai.correctedShare: the readings of each day, their cost and corrections", async () => {
    const db = await seeded();
    await db
      .insertInto("ai_reading")
      .values([reading("r1", 1), reading("r2", 0)])
      .execute();
    expect(await db.selectFrom("kpi_ai_day").selectAll().execute()).toEqual([
      { day: "2026-12-16", readings: 2, cost_usd_e6: 6000, corrected: 1 },
    ]);
  });
});

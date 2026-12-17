// Historial de precios against the real server (ADR-0046): the imports of every supplier, newest first, and what
// each one changed (CU-04, RF-LP-07, P-12b).
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import type { Database } from "@backend/db/schema";
import type { PriceChange } from "@shared/lists/types";
import type { HistoryData } from "@shared/price-history/types";

const at = "2026-12-01T15:00:00.000Z";

// Two lists of ERPA (the second with every kind of change) and one of 3GE today.
const filled = async (db: Kysely<Database>): Promise<void> => {
  await db
    .insertInto("supplier")
    .values([
      { id: "s1", name: "ERPA", created_at: at },
      { id: "s2", name: "3GE", created_at: at },
    ])
    .execute();
  const product = {
    supplier_id: "s1",
    search_text: "",
    is_list_with_vat: 0 as const,
    vat_rate_e2: 2100,
    status: "listed" as const,
    stock_milli: 0,
    is_counted: 0 as const,
    catalog_version: 1,
    created_at: at,
  };
  await db
    .insertInto("product")
    .values([
      { ...product, id: "p1", code: "L1", name: "Llave", list_price_e4: 1_100_000 },
      { ...product, id: "p2", code: "L2", name: "Pinza", list_price_e4: 1_900_000 },
      { ...product, id: "p3", code: "L3", name: "Sierra", list_price_e4: 3_000_000, status: "discontinued" },
      { ...product, id: "p4", code: "L4", name: "Nivel", list_price_e4: 4_000_000 },
      { ...product, id: "p5", code: "L5", name: "Martillo", list_price_e4: 600_000 },
      { ...product, id: "p6", code: "A0", name: "Alicate", list_price_e4: 500_000 },
    ])
    .execute();
  const counts = {
    product_count: 3,
    new_count: 0,
    up_count: 0,
    down_count: 0,
    gone_count: 0,
    unread_count: 0,
  };
  await db
    .insertInto("list_import")
    .values([
      {
        ...counts,
        id: "e11",
        supplier_id: "s1",
        file_name: "noviembre.csv",
        imported_at: "2026-11-04T15:00:00.000Z",
        day: "2026-11-04",
        average_change_e2: null,
      },
      {
        ...counts,
        id: "e12",
        supplier_id: "s1",
        file_name: "diciembre.csv",
        imported_at: "2026-12-02T15:00:00.000Z",
        day: "2026-12-02",
        up_count: 2,
        down_count: 1,
        new_count: 2,
        gone_count: 1,
        average_change_e2: 480,
      },
      {
        ...counts,
        id: "g12",
        supplier_id: "s2",
        file_name: "3GE.xlsx",
        imported_at: "2026-12-16T12:12:00.000Z",
        day: "2026-12-16",
        average_change_e2: null,
      },
    ])
    .execute();
  await db
    .insertInto("list_price_change")
    .values([
      { import_id: "e12", product_id: "p1", before_e4: 1_000_000, now_e4: 1_100_000 },
      { import_id: "e12", product_id: "p2", before_e4: 2_000_000, now_e4: 1_900_000 },
      { import_id: "e12", product_id: "p5", before_e4: 400_000, now_e4: 600_000 },
      { import_id: "e12", product_id: "p3", before_e4: 3_000_000, now_e4: null },
      { import_id: "e12", product_id: "p4", before_e4: null, now_e4: 4_000_000 },
      { import_id: "e12", product_id: "p6", before_e4: null, now_e4: 500_000 },
    ])
    .execute();
};

const historyApp = async () => {
  const app = await testApp();
  await filled(app.db);
  return app;
};

describe("Historial de precios", () => {
  it("RF-LP-07: every import, newest first, and the changes of the newest one", async () => {
    const { request } = await historyApp();
    const data = (await (await request("/api/price-history/history")).json()) as HistoryData;
    expect(data.imports.map(({ id, importedAt, averageChange }) => [id, importedAt, averageChange])).toEqual([
      ["g12", "Hoy, 09:12", null],
      ["e12", "02/12", 4.8],
      ["e11", "04/11", null],
    ]);
    expect(data.imports[1]).toMatchObject({
      supplier: "ERPA",
      file: "diciembre.csv",
      upCount: 2,
      downCount: 1,
    });
    expect(data.changes).toEqual({ g12: [] });
    expect(data.suppliers).toEqual(["3GE", "ERPA"]);
  });

  it("RF-LP-07: opened from Planillas, the import asked for, the biggest changes first", async () => {
    const { request } = await historyApp();
    const data = (await (await request("/api/price-history/history?imp=e12")).json()) as HistoryData;
    expect(data.changes["e12"]?.map(({ code, before, now }) => [code, before, now])).toEqual([
      ["L5", 40, 60],
      ["L1", 100, 110],
      ["L2", 200, 190],
      ["A0", null, 50],
      ["L4", null, 400],
      ["L3", 300, null],
    ]);
    expect(data.changes["e12"]?.[0]).toMatchObject({ name: "Martillo", productId: "p5" });
  });

  it("RF-LP-07: an import's changes when another is chosen", async () => {
    const { request } = await historyApp();
    const changes = (await (await request("/api/price-history/changes?imp=e12")).json()) as PriceChange[];
    expect(changes).toHaveLength(6);
    expect(await (await request("/api/price-history/changes")).json()).toEqual([]);
  });

  it("P-12b: with no import yet, nothing opens", async () => {
    const { request } = await testApp();
    expect(await (await request("/api/price-history/history")).json()).toEqual({
      imports: [],
      changes: {},
      suppliers: [],
    });
  });
});

// The invented imports of Planillas e Historial de precios (CU-04) for `pnpm dev:full` and the end-to-end tests: a
// sheet in force for each common supplier (no file: the seed stores none), ERPA's two lists with the prices that
// changed, 3GE's and IXNOVA's first ones, and ERPA's VAT answer. The prices end as the common products have them.
import type { Insertable, Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { toE4 } from "@shared/units/toE4";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const { suppliers, products } = commonIds;
const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;
const daysBefore = (clock: Date, days: number): Date => new Date(clock.getTime() - days * 86_400_000);

// [import id, supplier, file, days before, products, new, up, average change e2 or null]
const imports = [
  [id(401), suppliers.erpa, "Lista ERPA noviembre.xlsx", 42, 3, 3, 0, null],
  [id(402), suppliers.ixnova, "IXNOVA lista 48.xlsx", 21, 4, 4, 0, null],
  [id(403), suppliers.threeGe, "3GE_precios_1225.xlsx", 14, 1, 1, 0, null],
  [id(404), suppliers.erpa, "Lista ERPA diciembre.xlsx", 0.125, 3, 0, 3, 480],
] as const;

// [import, product, before, now] in pesos.
const changes = [
  [id(401), products.tape, null, 2098],
  [id(401), products.wrench, null, 8990],
  [id(401), products.superglue, null, 6980],
  [id(402), products.contactCement, null, 2815.2],
  [id(402), products.cuttingDisc, null, 1420.55],
  [id(402), products.silicone, null, 3180.5],
  [id(402), products.screw, null, 41.3],
  [id(403), products.cable, null, 890],
  [id(404), products.tape, 2098, 2150.75],
  [id(404), products.wrench, 8990, 9420.1],
  [id(404), products.superglue, 6980, 7250.4],
] as const;

const importRows = (clock: Date): Insertable<Database["list_import"]>[] =>
  imports.map(([importId, supplierId, file, days, productCount, newCount, upCount, average]) => {
    const at = daysBefore(clock, days);
    return {
      id: importId,
      supplier_id: supplierId,
      file_name: file,
      imported_at: at.toISOString(),
      day: businessDay(at),
      product_count: productCount,
      new_count: newCount,
      up_count: upCount,
      down_count: 0,
      gone_count: 0,
      unread_count: 0,
      average_change_e2: average,
      is_with_vat: 0,
    };
  });

const parserOf: Record<string, string> = {
  [suppliers.erpa]: "erpa",
  [suppliers.ixnova]: "ixnova",
  [suppliers.threeGe]: "3ge",
};

// The last import of each supplier is its sheet in force.
const sheetRows = (rows: Insertable<Database["list_import"]>[]): Insertable<Database["supplier_sheet"]>[] =>
  rows.slice(1).map((row, index) => ({
    id: id(411 + index),
    supplier_id: row.supplier_id,
    file_hash: String(index + 1).repeat(64),
    file_kind: "xlsx",
    file_name: row.file_name,
    state: "current",
    parser_id: parserOf[row.supplier_id] as string,
    uploaded_at: row.imported_at,
    imported_at: row.imported_at,
    product_count: row.product_count,
    offer_count: 0,
    is_with_vat: 0,
    vat_source: row.supplier_id === suppliers.erpa ? "answered" : "sheet",
    parser_requested_at: null,
    parser_request_state: null,
    parser_issue_number: null,
  }));

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const rows = importRows(clock);
  await db.insertInto("list_import").values(rows).execute();
  await db
    .insertInto("list_price_change")
    .values(
      changes.map(([importId, productId, before, now]) => ({
        import_id: importId,
        product_id: productId,
        before_e4: before === null ? null : toE4(before),
        now_e4: toE4(now),
      })),
    )
    .execute();
  await db.insertInto("supplier_sheet").values(sheetRows(rows)).execute();
  await db
    .insertInto("parser_vat")
    .values({
      parser_id: "erpa",
      is_with_vat: 0,
      answered_at: (rows[3] as Insertable<Database["list_import"]>).imported_at,
    })
    .execute();
};

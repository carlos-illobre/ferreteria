// RF-PR-16 ADR-0065: the products already imported: the ones of the lists that say no rate, and the provisional ones, follow
// Administración from now on; no rate changes.
import { expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const name = "202701010000_lists_generalVat";
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file < name));
const at = "2026-12-16T15:00:00.000Z";

it("RF-PR-16: who follows Administración, and every rate as it was", async () => {
  const db = openDatabase(":memory:");
  await migrate(db, before);
  for (const parser of ["erpa", "3ge", "ixnova"]) {
    await db.insertInto("supplier").values({ id: parser, name: parser, created_at: at }).execute();
    await db
      .insertInto("supplier_sheet")
      .values({
        ...{ id: parser, supplier_id: parser, file_hash: null, file_kind: "xlsx", file_name: "Lista.xlsx" },
        ...{ state: "current", parser_id: parser, uploaded_at: at, imported_at: at, product_count: 1 },
        ...{ offer_count: 0, is_with_vat: 0, vat_source: "sheet", parser_requested_at: null },
        ...{ parser_request_state: null, parser_issue_number: null },
      })
      .execute();
  }
  for (const [id, supplier_id, status, vat_rate_e2] of [
    ["erpa", "erpa", "listed", 2100],
    ["gone", "erpa", "discontinued", 2100],
    ["3ge", "3ge", "listed", 2100],
    ["ixnova", "ixnova", "listed", 2100],
    ["half", "ixnova", "listed", 1050],
    ["note", "ixnova", "provisional", 2100],
  ] as const)
    await db
      .insertInto("product")
      .values({
        ...{ id, supplier_id, code: id, name: id, search_text: id, list_price_e4: 10_000 },
        ...{ is_list_with_vat: 0, vat_rate_e2, status, stock_milli: 0, is_counted: 0 },
        ...{ catalog_version: 7, created_at: at },
      })
      .execute();
  await migrate(db, migrationFiles);
  const rows = await db
    .selectFrom("product")
    .select(["id", "vat_rate_e2", "is_vat_general", "catalog_version"])
    .orderBy("id")
    .execute();
  expect(rows.map((row) => Object.values(row))).toEqual([
    ["3ge", 2100, 1, 7],
    ["erpa", 2100, 1, 7],
    ["gone", 2100, 1, 7],
    ["half", 1050, 0, 7],
    ["ixnova", 2100, 0, 7],
    ["note", 2100, 1, 7],
  ]);
});

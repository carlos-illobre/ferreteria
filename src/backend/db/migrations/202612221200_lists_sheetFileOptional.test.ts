// RF-CF-07, RF-LP-18: the sheets a database already has keep every column through the migration that lets a sheet
// in force lose its file, and the catalog indicator still counts the suppliers with a list.
import { describe, expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const name = "202612221200_lists_sheetFileOptional";
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file !== name));

const sheet = {
  id: "sheet-1",
  supplier_id: "supplier-1",
  file_hash: "a".repeat(64),
  file_kind: "xlsx" as const,
  file_name: "Lista ERPA.xlsx",
  state: "current" as const,
  parser_id: "erpa",
  uploaded_at: "2026-12-16T15:00:00.000Z",
  imported_at: "2026-12-16T15:00:00.000Z",
  product_count: 3,
  offer_count: 1,
  is_with_vat: 0 as const,
  vat_source: "sheet" as const,
  parser_requested_at: "2026-12-15T15:00:00.000Z",
  parser_request_state: "imported" as const,
  parser_issue_number: 7,
};

describe("lists_sheetFileOptional", () => {
  it("RF-LP-18: every sheet keeps its row as it was, and a sheet in force may then lose its file", async () => {
    const db = openDatabase(":memory:");
    await migrate(db, before);
    await db
      .insertInto("supplier")
      .values({ id: "supplier-1", name: "ERPA", created_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    await db.insertInto("supplier_sheet").values(sheet).execute();
    await migrate(db, migrationFiles);
    expect(await db.selectFrom("supplier_sheet").selectAll().execute()).toEqual([sheet]);
    expect(await db.selectFrom("kpi_catalog").select("suppliers_with_list").execute()).toEqual([
      { suppliers_with_list: 1 },
    ]);
    await db.updateTable("supplier_sheet").set({ file_hash: null }).execute();
    expect(await db.selectFrom("supplier_sheet").select("file_hash").execute()).toEqual([
      { file_hash: null },
    ]);
  });
});

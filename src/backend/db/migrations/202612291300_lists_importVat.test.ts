// RF-LP-06: the imports already recorded say whether their prices include VAT, as their supplier's products do.
import { expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

const name = "202612291300_lists_importVat";
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file < name));
const at = "2026-12-16T15:00:00.000Z";

it("RF-LP-06: each import takes what its supplier's products in the list say; without any, nothing", async () => {
  const db = openDatabase(":memory:");
  await migrate(db, before);
  for (const [id, is_list_with_vat] of [
    ["with", 1],
    ["without", 0],
    ["empty", null],
  ] as const) {
    await db.insertInto("supplier").values({ id, name: id, created_at: at }).execute();
    await db
      .insertInto("list_import")
      .values({
        ...{ id, supplier_id: id, file_name: "Lista.xlsx", imported_at: at, day: "2026-12-16" },
        ...{ product_count: 1, new_count: 1, up_count: 0, down_count: 0, gone_count: 0, unread_count: 0 },
        average_change_e2: null,
      })
      .execute();
    if (is_list_with_vat === null) continue;
    await db
      .insertInto("product")
      .values({
        ...{ id, supplier_id: id, code: id, name: id, brand: null, presentation: null, search_text: id },
        ...{ units_per_pack: null, list_price_e4: 10_000, is_list_with_vat, vat_rate_e2: 2100 },
        ...{ supplier_price_e4: null, quantity_note: null, offer_price_e4: null, offer_until_day: null },
        ...{ unit: null, sale_step_milli: null, status: "listed", stock_milli: 0, is_counted: 0 },
        ...{ location: null, min_stock_milli: null, last_markup_e2: null, photo_hash: null },
        ...{
          thumb_hash: null,
          linked_product_id: null,
          list_sheet: null,
          catalog_version: 0,
          created_at: at,
        },
      })
      .execute();
  }
  await migrate(db, migrationFiles);
  expect(await db.selectFrom("list_import").select(["id", "is_with_vat"]).orderBy("id").execute()).toEqual([
    { id: "empty", is_with_vat: null },
    { id: "with", is_with_vat: 1 },
    { id: "without", is_with_vat: 0 },
  ]);
});

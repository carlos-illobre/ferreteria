// RF-VE-10 (ADR-0021 §3): the migration that marks the codes taken off keeps the ones a database had.
import { sql } from "kysely";
import { expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";

it("ADR-0021 §3: the codes a database had are all still the product's after the migration", async () => {
  const all = migrationFiles;
  const last = "202612301500_catalog_removedBarcode";
  const old = Object.fromEntries(Object.entries(all).filter(([k]) => k !== last));
  const db = openDatabase(":memory:");
  await migrate(db, old);
  await sql`pragma foreign_keys = off`.execute(db);
  await sql`insert into product_barcode (code, product_id, is_from_list, created_at) values ('1','p',1,'2026'),('2','p',0,'2026')`.execute(
    db,
  );
  await migrate(db, all);
  expect(
    (await db.selectFrom("product_barcode").select("is_removed").execute()).map((r) => r.is_removed),
  ).toEqual([0, 0]);
});

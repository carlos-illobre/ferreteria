// The common tables against the database the migrations leave (ADR-0022 §6).
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { Database } from "../schema";
import { seed } from "../seed/common";
import { commonIds } from "../seed/commonIds";
import type { CommonTables } from "./common";

const expected: ColumnKinds<CommonTables> = {
  supplier: { id: "text", name: "text", created_at: "text" },
  product: {
    id: "text",
    supplier_id: "text",
    code: "text null",
    name: "text",
    brand: "text null",
    presentation: "text null",
    search_text: "text",
    units_per_pack: "integer null",
    list_price_e4: "integer null",
    is_list_with_vat: "integer",
    vat_rate_e2: "integer",
    supplier_price_e4: "integer null",
    quantity_note: "text null",
    offer_price_e4: "integer null",
    offer_until_day: "text null",
    unit: "text null",
    sale_step_milli: "integer null",
    status: "text",
    stock_milli: "integer",
    is_counted: "integer",
    location: "text null",
    min_stock_milli: "integer null",
    last_markup_e2: "integer null",
    photo_hash: "text null",
    thumb_hash: "text null",
    list_sheet: "text null",
    linked_product_id: "text null",
    catalog_version: "integer",
    created_at: "text",
  },
  product_barcode: { code: "text", product_id: "text", is_from_list: "integer", created_at: "text" },
  stock_movement: {
    id: "text",
    product_id: "text",
    kind: "text",
    quantity_milli: "integer",
    stock_after_milli: "integer",
    origin_id: "text null",
    write_off_reason: "text null",
    reason_text: "text null",
    user_id: "text",
    created_at: "text",
    day: "text",
  },
  anomaly: {
    id: "text",
    type: "text",
    key: "text",
    subject: "text",
    data: "text null",
    origin_id: "text null",
    user_id: "text null",
    created_at: "text",
    day: "text",
    closed_at: "text null",
    reviewed_at: "text null",
    reviewed_by: "text null",
    review_comment: "text null",
  },
  param: { id: "text", value_e4: "integer", updated_at: "text" },
  fixed_cost_category: { name: "text", position: "integer" },
  file: { hash: "text", kind: "text", content_type: "text", bytes: "integer", created_at: "text" },
  counter: { name: "text", value: "integer" },
};

const now = "2026-12-16T15:00:00.000Z";
const { users, suppliers, products } = commonIds;

const seeded = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  await seed(db, new Date(now));
  return db;
};

describe("common tables", () => {
  it("ADR-0022 §6: they match the database the migrations leave", async () => {
    expect(await columnKinds(Object.keys(expected))).toEqual(expected);
  });

  it("RF-RE-03: the fixed cost categories start as alquiler, sueldos, servicios, impuestos and otros", async () => {
    const db = await seeded();
    const rows = await db.selectFrom("fixed_cost_category").select("name").orderBy("position").execute();
    expect(rows.map(({ name }) => name)).toEqual(["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"]);
  });

  it("ADR-0022 §5: the order numbers start at zero", async () => {
    const db = await seeded();
    const order = await db
      .selectFrom("counter")
      .select("value")
      .where("name", "=", "order")
      .executeTakeFirst();
    expect(order).toEqual({ value: 0 });
  });

  it("CU-03: an anomaly opens once per key, so registering it twice leaves one", async () => {
    const db = await seeded();
    const anomaly = {
      id: "a1",
      type: "lateOrder" as const,
      key: "lateOrder:o1",
      subject: "P-0045",
      created_at: now,
      day: "2026-12-16",
    };
    await db.insertInto("anomaly").values(anomaly).execute();
    await db
      .insertInto("anomaly")
      .values({ ...anomaly, id: "a2" })
      .onConflict((conflict) => conflict.column("key").doNothing())
      .execute();
    expect(await db.selectFrom("anomaly").select("id").execute()).toEqual([{ id: "a1" }]);
  });

  it("RF-LP-09: a code names one product of its supplier; another supplier may use it", async () => {
    const db = await seeded();
    const product = await db
      .selectFrom("product")
      .selectAll()
      .where("id", "=", products.tape)
      .executeTakeFirstOrThrow();
    const other = { ...product, id: "p-other", supplier_id: suppliers.threeGe };
    await db.insertInto("product").values(other).execute();
    const twice = db
      .insertInto("product")
      .values({ ...product, id: "p-twice" })
      .execute();
    await expect(twice).rejects.toThrow(/UNIQUE/);
  });

  it("ADR-0023 §6: a user who moved stock keeps its row, so the movement still says who", async () => {
    const db = await seeded();
    const removal = db.deleteFrom("authorized_user").where("id", "=", users[0]).execute();
    await expect(removal).rejects.toThrow(/FOREIGN KEY/);
  });
});

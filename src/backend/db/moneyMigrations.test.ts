// Migrations 202612311150 and 202612311155 over data from before: sales and invoices' prices stay, and the old voids still count as given back.
import { expect, it } from "vitest";
import { type Kysely, sql } from "kysely";
import { openDatabase } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";
import type { Database } from "./schema";

const isNew = (name: string): boolean => name.startsWith("202612311150") || name.startsWith("202612311155");
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([name]) => !isNew(name)));
const all = async (db: Kysely<Database>, table: string) =>
  (await sql.raw<object>(`select * from ${table}`).execute(db)).rows;

it("ADR-0021 §3: every row stays", async () => {
  const db = openDatabase(":memory:");
  await migrate(db, before);
  const at = "2026-12-10T12:00:00.000Z";
  await sql`pragma foreign_keys = off`.execute(db);
  await sql`insert into authorized_user (id, email, created_at) values ('u', 'a@ejemplo.com', ${at})`
    .execute(db)
    .catch(() => undefined);
  for (const [id, voided] of [
    ["s1", null],
    ["s2", at],
  ] as const)
    await db
      .insertInto("sale")
      .values({
        ...{
          id,
          sold_at: null,
          day: "2026-12-09",
          is_paper: 1,
          payment_method: "cash",
          invoice_type: "B",
          customer_id: null,
        },
        ...{
          surcharge_e2: 0,
          total_cents: 800000,
          voided_at: voided,
          void_reason: voided && "x",
          created_at: at,
        },
      } as never)
      .execute();
  await sql`insert into invoice_cost (product_id, cost_e4, list_price_e4, created_at, day) values ('p', 5, 10, ${at}, '2026-12-10')`.execute(
    db,
  );
  const old = [await all(db, "sale"), await all(db, "invoice_cost")];
  expect(old.map((rows) => rows.length)).toEqual([2, 1]);
  await migrate(db, migrationFiles);
  expect([(old[0] as object[]).map((row) => ({ ...row, is_void_money_back: null })), old[1]]).toEqual([
    await all(db, "sale"),
    await all(db, "invoice_cost"),
  ]);
});

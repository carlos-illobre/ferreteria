// The module's migration (ADR-0054 §2, ADR-0022 §6): it creates idempotency and its index and, run where they already
// exist (Ferrebress has them from its own migrations), it neither fails nor touches the rows.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { describe, expect, it } from "vitest";
import { up } from "../migrations/202612221200_request-guard_idempotency";
import { guardTestDb, migrateGuard } from "./guardFixtures";

describe("request-guard migration", () => {
  it("ADR-0022 §6: creates idempotency with its text and integer columns and its index", async () => {
    const db = new Kysely<unknown>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
    await migrateGuard(db);
    const tables = await db.introspection.getTables();
    expect(
      tables.map(({ name, columns }) => [name, columns.map((column) => [column.name, column.dataType])]),
    ).toEqual([
      [
        "idempotency",
        [
          ["user_id", "TEXT"],
          ["key", "TEXT"],
          ["request", "TEXT"],
          ["status", "INTEGER"],
          ["body", "TEXT"],
          ["created_at", "TEXT"],
        ],
      ],
    ]);
    const { rows } = await sql<{ name: string }>`select name from sqlite_master where type = 'index'`.execute(
      db,
    );
    expect(rows.map(({ name }) => name)).toContain("idempotency_created_at");
  });

  it("ADR-0054 §2: where the table already exists it does nothing and keeps the rows", async () => {
    const db = await guardTestDb();
    const row = {
      user_id: "u1",
      key: "k1",
      request: "POST /x",
      status: 200,
      body: "{}",
      created_at: "2026-12-22",
    };
    await db.insertInto("idempotency").values(row).execute();
    await expect(up(db as Kysely<unknown>, sql`strict`)).resolves.toBeUndefined();
    expect(await db.selectFrom("idempotency").selectAll().execute()).toEqual([row]);
  });
});

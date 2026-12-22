// The module's migration (ADR-0056 §2 and §5, ADR-0022 §6): it creates permission_notice and, run where the table
// already exists (Ferrebress has it from its own migration), it neither fails nor touches the rows.
import Sqlite from "better-sqlite3";
import { Kysely, SqliteDialect, sql } from "kysely";
import { describe, expect, it } from "vitest";
import { up } from "../migrations/202612221000_notices_permissionNotice";
import { migrateNotices, noticesTestDb, storeRow } from "./noticesFixtures";

describe("notices migration", () => {
  it("ADR-0022 §6: creates permission_notice with its text columns", async () => {
    const db = new Kysely<unknown>({ dialect: new SqliteDialect({ database: new Sqlite(":memory:") }) });
    await migrateNotices(db);
    const tables = await db.introspection.getTables();
    expect(
      tables.map(({ name, columns }) => [name, columns.map((column) => [column.name, column.dataType])]),
    ).toEqual([
      [
        "permission_notice",
        [
          ["id", "TEXT"],
          ["kind", "TEXT"],
          ["params", "TEXT"],
          ["created_at", "TEXT"],
        ],
      ],
    ]);
  });

  it("ADR-0056 §5: where the table already exists it does nothing and keeps the rows", async () => {
    const db = await noticesTestDb();
    const row = { id: "n001", kind: "noteShared", params: '{"title":"Prices"}', created_at: "2026-12-22" };
    await storeRow(db, row);
    await expect(up(db as Kysely<unknown>, sql`strict`)).resolves.toBeUndefined();
    expect(await db.selectFrom("permission_notice").selectAll().execute()).toEqual([row]);
  });
});

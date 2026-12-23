// The SQLite settings and write patterns the rest of the backend relies on (ADR-0021 §1, ADR-0022 §5).
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "kysely";
import { describe, expect, it } from "vitest";
import { databaseBytes, forgetSequences, forUpdate, openDatabase } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";

const now = "2026-12-16T15:00:00.000Z";

describe("dialect", () => {
  it("RNF-01, ADR-0021 §1: a file database runs in WAL with every commit on disk and foreign keys on", async () => {
    const db = openDatabase(join(mkdtempSync(join(tmpdir(), "ferrebress-")), "test.db"));
    const pragma = async (name: string): Promise<unknown> =>
      Object.values((await sql.raw(`pragma ${name}`).execute(db)).rows[0] as object)[0];
    expect(await pragma("journal_mode")).toBe("wal");
    expect(await pragma("synchronous")).toBe(2);
    expect(await pragma("foreign_keys")).toBe(1);
    await db.destroy();
  });

  it("ADR-0021 §1: an operation that fails halfway through its transaction leaves nothing written", async () => {
    const db = openDatabase(":memory:");
    await migrate(db, migrationFiles);
    const operation = db.transaction().execute(async (trx) => {
      await trx
        .insertInto("authorized_user")
        .values({ id: "u1", email: "user@example.com", created_at: now })
        .execute();
      await trx.insertInto("daily_run").values({ day: "2026-12-16", started_at: now }).execute();
      throw new Error("failed halfway");
    });
    await expect(operation).rejects.toThrow("failed halfway");
    expect(await db.selectFrom("authorized_user").selectAll().execute()).toEqual([]);
    expect(await db.selectFrom("daily_run").selectAll().execute()).toEqual([]);
  });

  it("ADR-0022 §5: a read-then-write reads with forUpdate inside the transaction that writes", async () => {
    const db = openDatabase(":memory:");
    await migrate(db, migrationFiles);
    await db.insertInto("daily_run").values({ day: "2026-12-16", started_at: now }).execute();
    const moved = await db.transaction().execute(async (trx) => {
      const run = await forUpdate(
        trx.selectFrom("daily_run").select("started_at").where("day", "=", "2026-12-16"),
      ).executeTakeFirstOrThrow();
      const later = new Date(Date.parse(run.started_at) + 60_000).toISOString();
      await trx.updateTable("daily_run").set({ started_at: later }).where("day", "=", "2026-12-16").execute();
      return later;
    });
    expect(await db.selectFrom("daily_run").select("started_at").executeTakeFirst()).toEqual({
      started_at: moved,
    });
  });

  it("ADR-0046: a copy of a migrated database is a new one: what it writes stays out of the original", async () => {
    const original = openDatabase(":memory:");
    await migrate(original, migrationFiles);
    await original.insertInto("daily_run").values({ day: "2026-12-15", started_at: now }).execute();
    const copy = openDatabase(await databaseBytes(original));
    await copy.insertInto("daily_run").values({ day: "2026-12-16", started_at: now }).execute();
    const days = (db: typeof original) => db.selectFrom("daily_run").select("day").orderBy("day").execute();
    expect(await days(copy)).toEqual([{ day: "2026-12-15" }, { day: "2026-12-16" }]);
    expect(await days(original)).toEqual([{ day: "2026-12-15" }]);
    await expect(migrate(copy, migrationFiles)).resolves.toBeUndefined();
  });

  it("ADR-0048 §6: a technical table's counter is forgotten; the others' stay, and without counters nothing fails", async () => {
    const db = openDatabase(":memory:");
    await expect(forgetSequences(db, ["session"])).resolves.toBeUndefined();
    await sql`create table counted (id integer primary key autoincrement, a text)`.execute(db);
    await sql`create table kept (id integer primary key autoincrement, a text)`.execute(db);
    await sql`insert into counted (a) values ('x')`.execute(db);
    await sql`insert into kept (a) values ('x')`.execute(db);
    await forgetSequences(db, ["counted"]);
    const { rows } = await sql<{ name: string }>`select name from sqlite_sequence`.execute(db);
    expect(rows).toEqual([{ name: "kept" }]);
  });
});

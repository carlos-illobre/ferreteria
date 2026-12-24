// What the module cannot read of an edited table (ADR-0050 §3): with strict (tests, development) the write throws
// before it runs; without it, the entry keeps «cambio sin detalle» and the write runs. Writes of other tables and
// raw reads pass untouched.
import { DeleteQueryNode, RawNode, sql } from "kysely";
import { describe, expect, it } from "vitest";
import { act, auditTestHost, writtenEntries } from "./auditFixtures";
import { testTables, type TestDb } from "./auditHostFixtures";
import { planOf } from "./writePlan";

const row = { id: "n1", title: "Shopping", author_id: null, views: 0, token: null };

const unreadableCases: [string, (db: TestDb) => Promise<unknown>][] = [
  ["raw SQL that writes the table", (db) => sql`update note set title = 'x'`.execute(db)],
  [
    "a merge",
    (db) =>
      db
        .mergeInto("note")
        .using("author", "author.id", "note.author_id")
        .whenMatched()
        .thenDelete()
        .execute(),
  ],
  [
    "an insert from a select",
    (db) =>
      db
        .insertInto("note")
        .columns(["id", "title", "views"])
        .expression(db.selectFrom("author").select(["id", "name", sql.lit(0).as("views")]))
        .execute(),
  ],
  ["an insert of default values", (db) => db.insertInto("note").defaultValues().execute()],
  [
    "an insert whose key is an expression",
    (db) =>
      db
        .insertInto("note")
        .values({ ...row, id: sql`'n9'` })
        .execute(),
  ],
  [
    "an insert without its key",
    (db) =>
      db
        .insertInto("note")
        .values({ title: "x", views: 0 } as never)
        .execute(),
  ],
  [
    "an update over another table",
    (db) => db.updateTable("note").from("author").set({ title: "x" }).execute(),
  ],
  ["an update of the key", (db) => db.updateTable("note").set({ id: "n7" }).execute()],
  ["a delete using another table", (db) => db.deleteFrom("note").using("author").execute()],
  ["a delete from two tables", (db) => db.deleteFrom(["note", "author"]).execute()],
  [
    "a savepoint",
    async (db) => {
      const trx = await db.startTransaction().execute();
      try {
        await trx.savepoint("first").execute();
      } finally {
        await trx.rollback().execute();
      }
    },
  ],
];

describe("unreadable writes", () => {
  it.each(unreadableCases)("ADR-0050 §3: with strict, %s throws before it runs", async (_name, write) => {
    const host = await auditTestHost();
    await host.db.insertInto("note").values(row).execute();
    expect(await act(host, () => write(host.db))).toBe(500);
    const [entry] = await writtenEntries(host.db);
    expect(entry).toMatchObject({ outcome: "rejected", outcome_code: "server_error", changes: [] });
    expect(await host.db.selectFrom("note").selectAll().execute()).toEqual([row]);
  });

  it("ADR-0050 §3: without strict, raw SQL and a savepoint leave a change without detail and run", async () => {
    const host = await auditTestHost({ strict: false });
    await host.db.insertInto("note").values(row).execute();
    await act(host, async () => {
      await sql`update note set title = 'Raw'`.execute(host.db);
      const trx = await host.db.startTransaction().execute();
      const saved = await trx.savepoint("first").execute();
      await trx.updateTable("note").set({ views: 2 }).execute();
      await saved.rollbackToSavepoint("first").execute();
      await saved.releaseSavepoint("first").execute();
      await trx.updateTable("note").set({ views: 1 }).execute();
      await trx.commit().execute();
    });
    const [entry] = await writtenEntries(host.db);
    const unknown = { table: "note", key: null, kind: "unknown", fields: {} };
    expect(entry).toMatchObject({ outcome: "done", changes: [unknown, unknown] });
    expect(await host.db.selectFrom("note").select(["title", "views"]).execute()).toEqual([
      { title: "Raw", views: 1 },
    ]);
  });

  it("ADR-0050 §3: raw SQL that only reads, or writes a table the action does not edit, passes", async () => {
    const host = await auditTestHost();
    await act(host, async () => {
      await sql`select count(*) from note`.execute(host.db);
      await sql`insert into note_log (note_id, line) values ('n1', 'x')`.execute(host.db);
    });
    expect((await writtenEntries(host.db)).map(({ changes }) => changes)).toEqual([[]]);
  });

  it("ADR-0050 §3: a write whose table is not a plain name is no table the module knows", () => {
    const node = DeleteQueryNode.create([RawNode.createWithSql("note")]);
    expect(planOf(node, new Set(["note"]), testTables)).toBeNull();
  });
});

// The driver around the host's (ADR-0050 §3, §11): a transaction's changes stay when it commits and go when it rolls
// back; outside an action nothing is noted (RF-AU-02); reads and tables the action does not edit pass untouched; any
// dialect works under it, also one without savepoints.
import Sqlite from "better-sqlite3";
import { SqliteDialect, type Dialect } from "kysely";
import { describe, expect, it } from "vitest";
import { act, auditTestHost, writtenEntries, type AuditTestHost } from "./auditFixtures";
import { seedNotes, type TestDb } from "./auditHostFixtures";

const row = { id: "n1", title: "Shopping", author_id: null, views: 0, token: null };

const seeded = async (): Promise<AuditTestHost> => {
  const host = await auditTestHost();
  await seedNotes(host.db);
  return host;
};

const changesOf = async (db: TestDb): Promise<unknown[]> =>
  (await writtenEntries(db)).map(({ changes }) => changes);

// The same dialect with a driver that has no savepoints.
const withoutSavepoints = (dialect: Dialect): Dialect => ({
  createAdapter: () => dialect.createAdapter(),
  createIntrospector: (db) => dialect.createIntrospector(db),
  createQueryCompiler: () => dialect.createQueryCompiler(),
  createDriver: () => {
    const driver = dialect.createDriver();
    return {
      init: () => driver.init(),
      acquireConnection: () => driver.acquireConnection(),
      beginTransaction: (connection, settings) => driver.beginTransaction(connection, settings),
      commitTransaction: (connection) => driver.commitTransaction(connection),
      rollbackTransaction: (connection) => driver.rollbackTransaction(connection),
      releaseConnection: (connection) => driver.releaseConnection(connection),
      destroy: () => driver.destroy(),
    };
  },
});

describe("auditedDialect", () => {
  it("RF-AU-05: a table the action does not edit passes without being read", async () => {
    const host = await seeded();
    await act(host, async () => {
      await host.db.insertInto("note_log").values({ note_id: "n1", line: "seen" }).execute();
      await host.db.updateTable("author").set({ city: "Mendoza" }).execute();
    });
    expect(await changesOf(host.db)).toEqual([[]]);
  });

  it("RF-AU-05: in a transaction the changes stay when it commits and go when it rolls back", async () => {
    const host = await seeded();
    await act(host, async () => {
      await host.db
        .transaction()
        .execute((trx) => trx.updateTable("note").set({ title: "A" }).where("id", "=", "n1").execute());
      await host.db
        .transaction()
        .execute(async (trx) => {
          await trx.updateTable("note").set({ title: "B" }).where("id", "=", "n2").execute();
          throw new Error("rolled back");
        })
        .catch(() => undefined);
      await host.db.updateTable("note").set({ title: "C" }).where("id", "=", "n2").execute();
    });
    expect(await changesOf(host.db)).toEqual([
      [
        { table: "note", key: { id: "n1" }, kind: "update", fields: { title: ["Shopping", "A"] } },
        { table: "note", key: { id: "n2" }, kind: "update", fields: { title: ["Chores", "C"] } },
      ],
    ]);
  });

  it("RF-AU-02: outside an action the driver notes nothing and writes as always", async () => {
    const host = await seeded();
    await host.db.updateTable("note").set({ title: "System" }).execute();
    await host.db.transaction().execute((trx) => trx.deleteFrom("note").where("id", "=", "n2").execute());
    expect(await writtenEntries(host.db)).toEqual([]);
    expect(await host.db.selectFrom("note").select("title").execute()).toEqual([{ title: "System" }]);
  });

  it("RF-AU-05: a read inside an action passes through, streamed or not", async () => {
    const host = await seeded();
    const titles: string[] = [];
    await act(host, async () => {
      for await (const { title } of host.db.selectFrom("note").select("title").orderBy("id").stream())
        titles.push(title);
      titles.push(...(await host.db.selectFrom("note").select("title").execute()).map(({ title }) => title));
    });
    expect(titles).toEqual(["Shopping", "Chores", "Shopping", "Chores"]);
    expect(await changesOf(host.db)).toEqual([[]]);
  });

  it("RF-AU-02: a savepoint outside an action passes", async () => {
    const host = await auditTestHost();
    const trx = await host.db.startTransaction().execute();
    await trx.savepoint("first").execute();
    await trx.commit().execute();
    expect(await writtenEntries(host.db)).toEqual([]);
  });

  it("ADR-0050 §11: a dialect without savepoints works under the wrapper and still has none", async () => {
    const dialect = withoutSavepoints(new SqliteDialect({ database: new Sqlite(":memory:") }));
    const host = await auditTestHost({ dialect });
    expect(await act(host, () => host.db.insertInto("note").values(row).execute())).toBe(200);
    const trx = await host.db.startTransaction().execute();
    await expect(trx.savepoint("first").execute()).rejects.toThrow(/savepoint/i);
    await trx.rollback().execute();
    await host.db.destroy();
  });
});

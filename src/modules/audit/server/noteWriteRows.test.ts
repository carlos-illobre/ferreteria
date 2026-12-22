// Which rows an action changed by hand (RF-AU-05, ADR-0050 §3): several rows of one write, an aliased table, a key
// of two columns, and inserts whose values are not all plain; each row with its targets.
import { sql } from "kysely";
import { describe, expect, it } from "vitest";
import { act, auditTestHost, writtenEntries, type AuditTestHost } from "./auditFixtures";
import { seedNotes, type TestDb } from "./auditHostFixtures";

const seeded = async (): Promise<AuditTestHost> => {
  const host = await auditTestHost();
  await seedNotes(host.db);
  return host;
};

const changesOf = async (db: TestDb): Promise<unknown[]> =>
  (await writtenEntries(db)).map(({ changes }) => changes);

describe("noteWrite rows", () => {
  it("RF-AU-05: several rows of one write, each with its targets; an update that takes no row is no change", async () => {
    const host = await seeded();
    await act(host, async () => {
      await host.db.updateTable("note").set({ author_id: "a2" }).execute();
      await host.db.deleteFrom("note").where("id", "=", "none").execute();
    });
    const [entry] = await writtenEntries(host.db);
    expect(entry?.changes.map(({ key }) => key)).toEqual([{ id: "n1" }, { id: "n2" }]);
    expect(entry?.targets).toEqual([
      { kind: "note", id: "n1", name: "Shopping" },
      { kind: "note", id: "n2", name: "Chores" },
    ]);
  });

  it("RF-AU-05: an aliased update reads its rows through the alias", async () => {
    const host = await seeded();
    await act(host, () =>
      host.db.updateTable("note as n").set({ title: "Aliased" }).where("n.id", "=", "n1").execute(),
    );
    expect(await changesOf(host.db)).toEqual([
      [{ table: "note", key: { id: "n1" }, kind: "update", fields: { title: ["Shopping", "Aliased"] } }],
    ]);
  });

  it("RF-AU-05: rows with a key of two columns, each with its targets", async () => {
    const host = await seeded();
    await act(
      host,
      async () => {
        await host.db
          .insertInto("note_tag")
          .values([
            { note_id: "n1", tag: "home" },
            { note_id: "n1", tag: "work" },
          ])
          .execute();
        await host.db.deleteFrom("note_tag").where("tag", "=", "home").execute();
      },
      { edits: ["note_tag"] },
    );
    const [entry] = await writtenEntries(host.db);
    expect(entry?.changes.map(({ key, kind }) => [key, kind])).toEqual([
      [{ note_id: "n1", tag: "home" }, "insert"],
      [{ note_id: "n1", tag: "work" }, "insert"],
      [{ note_id: "n1", tag: "home" }, "delete"],
    ]);
    expect(entry?.targets).toEqual([
      { kind: "note", id: "n1", name: null },
      { kind: "tag", id: "home", name: "home" },
      { kind: "tag", id: "work", name: "work" },
    ]);
  });

  it("RF-AU-05: an insert with an expression or a missing column outside its key still reads its rows", async () => {
    const host = await seeded();
    await act(host, () =>
      host.db
        .insertInto("note")
        .values([
          { id: "n3", title: sql<string>`'Ideas'`, author_id: null, views: 0, token: null },
          { id: "n4", title: "Plans", views: 0 },
        ])
        .execute(),
    );
    const [entry] = await writtenEntries(host.db);
    expect(entry?.changes.map(({ key, fields }) => [key, fields])).toEqual([
      [{ id: "n3" }, { id: [null, "n3"], title: [null, "Ideas"] }],
      [{ id: "n4" }, { id: [null, "n4"], title: [null, "Plans"] }],
    ]);
  });
});

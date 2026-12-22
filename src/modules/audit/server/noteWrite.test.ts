// What an action changed by hand (RF-AU-05, ADR-0050 §3): every form of write of an edited table (insert, insert that
// collides, update, delete); only the fields that changed; secret, personal and ignored columns; the targets of
// each row.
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

describe("noteWrite", () => {
  it("RF-AU-05: an insert keeps what is new, without the ignored column and with the secret only as changed", async () => {
    const host = await seeded();
    await act(host, () =>
      host.db
        .insertInto("note")
        .values({ id: "n3", title: "Ideas", author_id: "a1", views: 7, token: "t" })
        .execute(),
    );
    const [entry] = await writtenEntries(host.db);
    expect(entry?.changes).toEqual([
      {
        table: "note",
        key: { id: "n3" },
        kind: "insert",
        fields: {
          id: [null, "n3"],
          title: [null, "Ideas"],
          author_id: [null, "a1"],
          token: { changed: true },
        },
      },
    ]);
    expect(entry?.targets).toEqual([{ kind: "note", id: "n3", name: "Ideas" }]);
  });

  it("RF-AU-05: an update keeps only the fields that changed, before and after", async () => {
    const host = await seeded();
    await act(host, () =>
      host.db.updateTable("note").set({ title: "Groceries", views: 9 }).where("id", "=", "n1").execute(),
    );
    expect(await changesOf(host.db)).toEqual([
      [{ table: "note", key: { id: "n1" }, kind: "update", fields: { title: ["Shopping", "Groceries"] } }],
    ]);
  });

  it("RF-AU-05: a delete keeps what was deleted; a row its where took but the write left is no change", async () => {
    const host = await seeded();
    await act(host, () => host.db.deleteFrom("note").where("id", "=", "n2").execute());
    await act(host, () => host.db.updateTable("note").set({ title: "Shopping" }).execute());
    expect(await changesOf(host.db)).toEqual([
      [
        {
          table: "note",
          key: { id: "n2" },
          kind: "delete",
          fields: { id: ["n2", null], title: ["Chores", null], author_id: ["a1", null] },
        },
      ],
      [],
    ]);
  });

  it("RF-AU-05: an insert that collides and updates is an update; one that collides and does nothing, no change", async () => {
    const host = await seeded();
    await act(host, () =>
      host.db
        .insertInto("note")
        .values({ id: "n1", title: "Shopping list", author_id: null, views: 0, token: "secret-2" })
        .onConflict((conflict) =>
          conflict
            .column("id")
            .doUpdateSet((eb) => ({ title: eb.ref("excluded.title"), token: eb.ref("excluded.token") })),
        )
        .execute(),
    );
    await act(host, () =>
      host.db
        .insertInto("note")
        .values({ id: "n2", title: "Other", author_id: null, views: 0, token: null })
        .onConflict((conflict) => conflict.doNothing())
        .execute(),
    );
    expect(await changesOf(host.db)).toEqual([
      [
        {
          table: "note",
          key: { id: "n1" },
          kind: "update",
          fields: { title: ["Shopping", "Shopping list"], token: { changed: true } },
        },
      ],
      [],
    ]);
  });

  it("RF-AU-14: a personal column is kept only as changed, and its target has no name", async () => {
    const host = await seeded();
    await act(
      host,
      () =>
        host.db
          .updateTable("author")
          .set({ name: "Otro nombre", city: "Córdoba" })
          .where("id", "=", "a1")
          .execute(),
      { type: "authors.saved", edits: ["author"] },
    );
    const [entry] = await writtenEntries(host.db);
    expect(entry?.changes).toEqual([
      {
        table: "author",
        key: { id: "a1" },
        kind: "update",
        fields: { name: { changed: true }, city: ["Rosario", "Córdoba"] },
      },
    ]);
    expect(entry?.targets).toEqual([{ kind: "author", id: "a1", name: null }]);
  });
});

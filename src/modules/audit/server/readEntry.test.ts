// An entry opened (RF-AU-19, ADR-0050 §9): who, what with each change in order and the summary, whom or what,
// when, where and why; an id no entry has gives nothing.
import { describe, expect, it } from "vitest";
import { act, auditTestHost } from "./auditFixtures";
import { seedNotes } from "./auditHostFixtures";
import { readEntry } from "./readEntry";

describe("readEntry", () => {
  it("RF-AU-19: the detail with its changes in order, its targets, where and why", async () => {
    const host = await auditTestHost();
    await seedNotes(host.db);
    await act(
      host,
      async () => {
        host.kit.notePermission("notes.edit");
        await host.db
          .updateTable("note")
          .set({ title: "Groceries", token: "secret-2" })
          .where("id", "=", "n1")
          .execute();
        await host.db.deleteFrom("note").where("id", "=", "n2").execute();
        host.kit.auditSummary({ counts: { lines: 3 } });
      },
      { headers: { device: "desktop", "acted-at": "2026-12-22T11:58:00.000Z" } },
    );
    expect(await readEntry(host.db, "entry-1")).toEqual({
      id: "entry-1",
      seq: 1,
      at: "2026-12-22T12:00:00.000Z",
      userId: "user-1",
      type: "notes.saved",
      outcome: "done",
      outcomeCode: null,
      counts: { lines: 3 },
      targets: [
        { kind: "note", id: "n1", name: "Groceries" },
        { kind: "note", id: "n2", name: "Chores" },
      ],
      group: "notes",
      where: {
        device: "desktop",
        sessionRef: "session-ref-1",
        ip: "addr-1",
        route: expect.stringMatching(/^POST \/act\/\d+$/),
        deviceAt: "2026-12-22T11:58:00.000Z",
      },
      reasons: [{ permission: "notes.edit", name: "notes.edit", grantedBy: [], confirmation: null }],
      changes: [
        {
          table: "note",
          key: { id: "n1" },
          kind: "update",
          fields: { title: ["Shopping", "Groceries"], token: { changed: true } },
        },
        {
          table: "note",
          key: { id: "n2" },
          kind: "delete",
          fields: { id: ["n2", null], title: ["Chores", null], author_id: ["a1", null] },
        },
      ],
    });
  });

  it("RF-AU-19: an id no entry has gives null", async () => {
    const { db } = await auditTestHost();
    expect(await readEntry(db, "entry-9")).toBeNull();
  });
});

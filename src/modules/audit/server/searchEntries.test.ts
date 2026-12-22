// The «Actividad» list (RF-AU-19, ADR-0050 §9): each filter alone and together, newest first by seq, 50 at a time
// unless said, with the seq of the next page.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { auditFilterSchema } from "../shared/auditSchemas";
import type { AuditFilter } from "../shared/types";
import { auditTestHost } from "./auditFixtures";
import { sealed } from "./auditEntryFixtures";
import type { TestDb } from "./auditHostFixtures";
import { searchEntries } from "./searchEntries";

const note = { kind: "note", id: "n1", name: "Shopping" };
const author = { kind: "author", id: "a1", name: null };

const logWithFive = async (): Promise<TestDb> => {
  const { db } = await auditTestHost();
  await sealed(db, [
    { id: "e1", at: "2026-01-03T10:00:00.000Z", targets: [note] },
    { id: "e2", at: "2026-01-04T10:00:00.000Z", user: "user-2", targets: [note, author] },
    { id: "e3", at: "2026-01-05T10:00:00.000Z", type: "authors.saved", group: "authors", targets: [author] },
    { id: "e4", at: "2026-01-06T10:00:00.000Z", outcome: "rejected", code: "note_changed" },
    { id: "e5", at: "2026-01-07T10:00:00.000Z", user: "user-2", type: "notes.deleted", counts: { tags: 2 } },
  ]);
  return db;
};

const ids = async (db: TestDb, filter: AuditFilter): Promise<string[]> =>
  (await searchEntries(db, filter)).entries.map(({ id }) => id);

describe("searchEntries", () => {
  it("RF-AU-19: with no filter, every entry, the newest first, as the list shows it", async () => {
    const db = await logWithFive();
    const { entries, next } = await searchEntries(db, {});
    expect(entries.map(({ id }) => id)).toEqual(["e5", "e4", "e3", "e2", "e1"]);
    expect(next).toBeNull();
    expect(entries[0]).toEqual({
      id: "e5",
      seq: 5,
      at: "2026-01-07T10:00:00.000Z",
      userId: "user-2",
      type: "notes.deleted",
      outcome: "done",
      outcomeCode: null,
      counts: { tags: 2 },
      targets: [],
    });
    expect(entries[1]).toMatchObject({ outcome: "rejected", outcomeCode: "note_changed", counts: {} });
    expect(entries[3]?.targets).toEqual([author, note]);
  });

  it("RF-AU-19: each filter alone", async () => {
    const db = await logWithFive();
    expect(await ids(db, { from: "2026-01-05T10:00:00.000Z" })).toEqual(["e5", "e4", "e3"]);
    expect(await ids(db, { to: "2026-01-05T10:00:00.000Z" })).toEqual(["e2", "e1"]);
    expect(await ids(db, { doneBy: "user-2" })).toEqual(["e5", "e2"]);
    expect(await ids(db, { doneToKind: "author" })).toEqual(["e3", "e2"]);
    expect(await ids(db, { doneToId: "n1" })).toEqual(["e2", "e1"]);
    expect(await ids(db, { type: "notes.deleted" })).toEqual(["e5"]);
    expect(await ids(db, { group: "authors" })).toEqual(["e3"]);
    expect(await ids(db, { outcome: "rejected" })).toEqual(["e4"]);
    expect(await ids(db, { before: 3 })).toEqual(["e2", "e1"]);
  });

  it("RF-AU-19: filters together narrow the list; «Hecho a» by kind and id", async () => {
    const db = await logWithFive();
    expect(await ids(db, { doneBy: "user-2", doneToKind: "note", doneToId: "n1" })).toEqual(["e2"]);
    expect(await ids(db, { doneToKind: "author", doneToId: "n1" })).toEqual([]);
    expect(
      await ids(db, { from: "2026-01-04T00:00:00.000Z", to: "2026-01-07T00:00:00.000Z", group: "notes" }),
    ).toEqual(["e4", "e2"]);
    expect(await ids(db, { doneBy: "user-3" })).toEqual([]);
    const query = { doneBy: "user-2", outcome: "done", limit: "1" };
    expect(await ids(db, v.parse(auditFilterSchema, query))).toEqual(["e5"]);
  });

  it("RF-AU-19: 50 at a time unless said, by seq backwards, each page with the next", async () => {
    const { db } = await auditTestHost();
    await sealed(
      db,
      Array.from({ length: 52 }, (_, index) => ({ id: `e${index + 1}` })),
    );
    const first = await searchEntries(db, {});
    expect(first.entries.map(({ seq }) => seq)).toEqual(Array.from({ length: 50 }, (_, index) => 52 - index));
    expect(first.next).toBe(3);
    const last = await searchEntries(db, { before: first.next as number });
    expect([last.entries.map(({ seq }) => seq), last.next]).toEqual([[2, 1], null]);
    const two = await searchEntries(db, { limit: 2, before: 10 });
    expect([two.entries.map(({ seq }) => seq), two.next]).toEqual([[9, 8], 8]);
  });
});

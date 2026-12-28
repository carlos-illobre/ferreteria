// Deleting expired entries (RF-AU-15, ADR-0050 §7): only those written before the cut, at most max at a time, the
// oldest first and only from the start; the cut stays in the head.
import { describe, expect, it } from "vitest";
import { auditTestHost } from "./auditFixtures";
import { sealed } from "./auditEntryFixtures";
import type { TestDb } from "./auditHostFixtures";
import { pruneEntries } from "./pruneEntries";
import { verifyChain } from "./verifyChain";

const at = (day: number): string => `2026-01-0${day}T10:00:00.000Z`;
const note = { kind: "note", id: "n1", name: "A" };
const insert = { table: "note", key: { id: "n1" }, kind: "insert" as const, fields: {}, targets: [] };

const left = async (db: TestDb) => ({
  entries: (await db.selectFrom("audit_entry").select("id").orderBy("seq").execute()).map(({ id }) => id),
  changes: (await db.selectFrom("audit_change").select("entry_id").execute()).map(({ entry_id }) => entry_id),
  targets: (await db.selectFrom("audit_target").select("entry_id").execute()).map(({ entry_id }) => entry_id),
});

const logOf = async (days: readonly number[]): Promise<TestDb> => {
  const { db } = await auditTestHost();
  await sealed(
    db,
    days.map((day, index) => ({ id: `e${index + 1}`, at: at(day), changes: [insert], targets: [note] })),
  );
  return db;
};

describe("pruneEntries", () => {
  it("RF-AU-15: deletes only what was written before the cut, with its changes and targets; the cut stays in the head", async () => {
    const db = await logOf([1, 2, 3, 4]);
    const second = await db
      .selectFrom("audit_entry")
      .select("hash")
      .where("seq", "=", 2)
      .executeTakeFirstOrThrow();
    expect(await pruneEntries(db, { before: at(3), now: at(9), max: 1000 })).toBe(2);
    expect(await left(db)).toEqual({ entries: ["e3", "e4"], changes: ["e3", "e4"], targets: ["e3", "e4"] });
    expect(await db.selectFrom("audit_head").select(["seq", "pruned_seq", "pruned_hash"]).execute()).toEqual([
      { seq: 4, pruned_seq: 2, pruned_hash: second.hash },
    ]);
    expect(await pruneEntries(db, { before: at(3), now: at(9), max: 1000 })).toBe(0);
  });

  it("RF-AU-15: at most max at a time, the oldest first, until all have expired", async () => {
    const db = await logOf([1, 2, 3]);
    expect(await pruneEntries(db, { before: at(9), now: at(9), max: 2 })).toBe(2);
    expect((await left(db)).entries).toEqual(["e3"]);
    expect(await pruneEntries(db, { before: at(9), now: at(9), max: 2 })).toBe(1);
    expect(await left(db)).toEqual({ entries: [], changes: [], targets: [] });
    expect(await pruneEntries(db, { before: at(9), now: at(9), max: 2 })).toBe(0);
  });

  it("RF-AU-15: only from the start: an expired entry after one still kept waits for it", async () => {
    const db = await logOf([1, 5, 2]);
    expect(await pruneEntries(db, { before: at(3), now: at(9), max: 1000 })).toBe(1);
    expect((await left(db)).entries).toEqual(["e2", "e3"]);
  });

  it("RNF-33: one dated ahead does not hold back the expired ones after it; without any after it, it stays", async () => {
    const db = await logOf([1, 8, 2, 8, 4]);
    const limits = { before: at(3), now: at(5), max: 1 };
    for (const left of [1, 1, 1, 0]) expect(await pruneEntries(db, limits)).toBe(left);
    expect((await left(db)).entries).toEqual(["e4", "e5"]);
    expect((await verifyChain(db)).ok).toBe(true);
  });
});

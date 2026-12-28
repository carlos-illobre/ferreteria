// «Revisar el registro» (RF-AU-13, ADR-0050 §6): the whole chain matches; an entry changed, deleted or put in from
// outside gives the first that does not match; after deleting expired entries it is checked from the cut.
import { describe, expect, it } from "vitest";
import { auditTestHost } from "./auditFixtures";
import { sealed } from "./auditEntryFixtures";
import type { TestDb } from "./auditHostFixtures";
import { pruneEntries } from "./pruneEntries";
import { verifyChain } from "./verifyChain";

const at = (day: number): string => `2026-01-0${day}T10:00:00.000Z`;
const change = {
  table: "note",
  key: { id: "n1" },
  kind: "insert" as const,
  fields: { title: [null, "A"] as const },
};

const logWithFour = async (): Promise<TestDb> => {
  const { db } = await auditTestHost();
  await sealed(db, [
    { id: "e1", at: at(1), changes: [{ ...change, targets: [] }] },
    {
      id: "e2",
      at: at(2),
      targets: [
        { kind: "note", id: "n1", name: "A" },
        { kind: "author", id: "a1", name: null },
      ],
    },
    { id: "e3", at: at(3), counts: { tags: 1 } },
    { id: "e4", at: at(4) },
  ]);
  return db;
};

const brokenAt = (seq: number, id: string | null, day: number | null) => ({
  seq,
  id,
  at: day === null ? null : at(day),
});

describe("verifyChain", () => {
  it("RF-AU-13: the whole chain matches, since its first entry; an empty log too", async () => {
    expect(await verifyChain(await logWithFour())).toEqual({
      ok: true,
      checked: 4,
      since: at(1),
      brokenAt: null,
      broken: [],
    });
    const { db } = await auditTestHost();
    expect(await verifyChain(db)).toEqual({ ok: true, checked: 0, since: null, brokenAt: null, broken: [] });
  });

  it("RF-AU-13: an entry, a change or a target changed from outside is the first that does not match", async () => {
    const db = await logWithFour();
    await db.updateTable("audit_entry").set({ outcome: "rejected" }).where("id", "=", "e3").execute();
    expect(await verifyChain(db)).toEqual({
      ok: false,
      checked: 2,
      since: at(1),
      brokenAt: brokenAt(3, "e3", 3),
      broken: [brokenAt(3, "e3", 3)],
    });
    const changed = await logWithFour();
    await changed.updateTable("audit_change").set({ fields: "{}" }).execute();
    expect((await verifyChain(changed)).brokenAt).toEqual(brokenAt(1, "e1", 1));
    const target = await logWithFour();
    await target
      .insertInto("audit_target")
      .values({ entry_id: "e4", kind: "note", target_id: "n9", name_then: "Z" })
      .execute();
    expect((await verifyChain(target)).brokenAt).toEqual(brokenAt(4, "e4", 4));
  });

  it("RF-AU-13: a deleted entry makes the next one the first that does not match; the last ones, the missing one", async () => {
    const db = await logWithFour();
    await db.deleteFrom("audit_target").where("entry_id", "=", "e2").execute();
    await db.deleteFrom("audit_entry").where("id", "=", "e2").execute();
    expect(await verifyChain(db)).toMatchObject({ ok: false, checked: 1, brokenAt: brokenAt(3, "e3", 3) });
    const tail = await logWithFour();
    await tail.deleteFrom("audit_entry").where("seq", ">=", 3).execute();
    expect(await verifyChain(tail)).toMatchObject({
      ok: false,
      checked: 2,
      brokenAt: brokenAt(3, null, null),
    });
  });

  it("RF-AU-13: an entry put in from outside, past the head or in place of another, does not match", async () => {
    const db = await logWithFour();
    const last = await db
      .selectFrom("audit_entry")
      .selectAll()
      .where("seq", "=", 4)
      .executeTakeFirstOrThrow();
    await db
      .insertInto("audit_entry")
      .values({ ...last, id: "e5", seq: 5, at: at(5), prev_hash: last.hash })
      .execute();
    expect(await verifyChain(db)).toEqual({
      ok: false,
      checked: 4,
      since: at(1),
      brokenAt: brokenAt(5, "e5", 5),
      broken: [brokenAt(5, "e5", 5)],
    });
    const swapped = await logWithFour();
    await swapped.deleteFrom("audit_entry").where("id", "=", "e4").execute();
    await swapped
      .insertInto("audit_entry")
      .values({ ...last, id: "e9" })
      .execute();
    expect((await verifyChain(swapped)).brokenAt).toEqual(brokenAt(4, "e9", 4));
    await swapped
      .updateTable("audit_head")
      .set({ hash: "0".repeat(64) })
      .execute();
    await swapped.updateTable("audit_entry").set({ id: "e4" }).where("id", "=", "e9").execute();
    expect((await verifyChain(swapped)).brokenAt).toEqual(brokenAt(5, null, null));
  });

  it("RF-AU-13, RF-AU-15: after deleting expired entries, the chain is checked from the cut", async () => {
    const db = await logWithFour();
    expect(await pruneEntries(db, { before: at(3), now: at(9), max: 1000 })).toBe(2);
    expect(await verifyChain(db)).toEqual({ ok: true, checked: 2, since: at(3), brokenAt: null, broken: [] });
    await db
      .updateTable("audit_head")
      .set({ pruned_hash: "0".repeat(64) })
      .execute();
    expect((await verifyChain(db)).brokenAt).toEqual(brokenAt(3, "e3", 3));
  });

  it("S4 SRV-7: after a link that does not match it goes on, so a later change is found too", async () => {
    const db = await logWithFour();
    await db
      .updateTable("audit_entry")
      .set({ outcome: "rejected" })
      .where("id", "in", ["e2", "e4"])
      .execute();
    expect(await verifyChain(db)).toMatchObject({
      checked: 1,
      brokenAt: brokenAt(2, "e2", 2),
      broken: [brokenAt(2, "e2", 2), brokenAt(4, "e4", 4)],
    });
  });

  it("S4 SRV-9: it awaits the host's pause between pages", async () => {
    const { db } = await auditTestHost();
    await sealed(
      db,
      Array.from({ length: 2001 }, (_, n) => ({ id: `p${n}`, at: at(1) })),
    );
    let pauses = 0;
    const check = await verifyChain(db, { pause: async () => void pauses++ });
    expect([check.ok, check.checked, pauses]).toEqual([true, 2001, 3]);
    await db.updateTable("audit_entry").set({ outcome: "rejected" }).where("id", "=", "p10").execute();
    expect(await verifyChain(db)).toMatchObject({ checked: 10, broken: [{ seq: 11, id: "p10" }] });
  });
});

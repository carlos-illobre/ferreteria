// The chain (RF-AU-13, ADR-0050 §6): each entry links to the one before through its hash, which covers the entry,
// its changes and its targets; the head keeps the last one; two actions at once seal one after the other.
import { describe, expect, it } from "vitest";
import { act, auditTestHost } from "./auditFixtures";
import type { TestDb } from "./auditHostFixtures";
import { chainHash } from "./chainHash";

const start = "0".repeat(64);

// Each entry's hash again, from its rows as stored, in the orders the chain hashes them.
const rehashed = async (
  db: TestDb,
): Promise<{ seq: number; prev: string; hash: string; again: string }[]> => {
  const entries = await db.selectFrom("audit_entry").selectAll().orderBy("seq").execute();
  return Promise.all(
    entries.map(async ({ hash, ...entry }) => {
      const changes = await db
        .selectFrom("audit_change")
        .selectAll()
        .where("entry_id", "=", entry.id)
        .orderBy("position")
        .execute();
      const targets = await db
        .selectFrom("audit_target")
        .selectAll()
        .where("entry_id", "=", entry.id)
        .orderBy(["kind", "target_id"])
        .execute();
      return { seq: entry.seq, prev: entry.prev_hash, hash, again: chainHash({ entry, changes, targets }) };
    }),
  );
};

const save = (db: TestDb, id: string, title: string): Promise<unknown> =>
  db.insertInto("note").values({ id, title, author_id: null, views: 0, token: null }).execute();

describe("sealEntry", () => {
  it("RF-AU-13: each entry links to the one before, its hash covers its rows, and the head keeps the last", async () => {
    const host = await auditTestHost();
    await act(host, () => save(host.db, "n1", "Shopping"));
    await act(host, async () => {
      await save(host.db, "n2", "Chores");
      host.kit.auditSummary({ targets: [{ kind: "author", id: "a1", name: null }] });
    });
    await act(host, () => save(host.db, "n3", "Recipes"));
    const chain = await rehashed(host.db);
    expect(chain.map(({ seq }) => seq)).toEqual([1, 2, 3]);
    expect(chain.map(({ prev }) => prev)).toEqual([start, chain[0]?.hash, chain[1]?.hash]);
    for (const { hash, again } of chain) expect(again).toBe(hash);
    const head = await host.db.selectFrom("audit_head").selectAll().execute();
    expect(head).toEqual([{ seq: 3, hash: chain[2]?.hash, pruned_seq: 0, pruned_hash: start }]);
  });

  it("RF-AU-13: a change made outside the app no longer matches its hash", async () => {
    const host = await auditTestHost();
    await act(host, () => save(host.db, "n1", "Shopping"));
    await host.db.updateTable("audit_change").set({ fields: "{}" }).execute();
    const [link] = await rehashed(host.db);
    expect(link?.again).not.toBe(link?.hash);
  });

  it("RF-AU-13: two actions at once are sealed in order, each linked to the one before", async () => {
    const host = await auditTestHost();
    await Promise.all([
      act(host, () => save(host.db, "n1", "Shopping")),
      act(host, () => save(host.db, "n2", "Chores")),
    ]);
    const chain = await rehashed(host.db);
    expect(chain.map(({ seq }) => seq)).toEqual([1, 2]);
    expect(chain[1]?.prev).toBe(chain[0]?.hash);
    for (const { hash, again } of chain) expect(again).toBe(hash);
  });
});

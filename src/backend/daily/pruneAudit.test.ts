// RF-AU-15, RF-AU-02, RF-AU-13 (ADR-0050 §7, ADR-0037): the daily task deletes the activity older than the years in
// force, never sooner than a lowering was announced, all of it that day in batches of 1000; it leaves no entry, and
// the chain is still checked from the cut.
import { describe, expect, it } from "vitest";
import { checkChain } from "@backend/app/auditChainCheck";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { postJson } from "@backend/app/postJson";
import { verifyChain } from "@modules/audit/server/verifyChain";
import { activityApp, entries, idsOf, run, sealedAt } from "./pruneFixtures";

describe("pruning the activity (daily)", () => {
  it("RF-AU-15: with 10 years, nothing that young goes", async () => {
    const app = await activityApp(entries);
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
  });

  it("RF-AU-15: lowered to 3 years, nothing goes until the seventh day; then what is older, and the chain is whole from the cut", async () => {
    const app = await activityApp(entries);
    await confirmedNow(app);
    await app.request("/api/audit/keeping", postJson({ years: 3, seen: { years: 10, checkDays: 7 } }));
    const kept = await idsOf(app);
    await run(app, "2026-12-22T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(kept);
    await run(app, "2026-12-23T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["mid", "new", kept.at(-1)]);
    expect(await verifyChain(app.db)).toMatchObject({ ok: true, checked: 3 });
  });

  it("RF-AU-02: deleting leaves no entry; all that is overdue goes the same day, 1000 at a time", async () => {
    const app = await activityApp(
      Array.from({ length: 1002 }, (_, n) => ({ id: `e${n}`, at: "2010-01-01T12:00:00.000Z" })),
    );
    await sealedAt(app, [{ id: "young", at: "2026-12-16T12:00:00.000Z" }]);
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["young"]);
    expect(await verifyChain(app.db)).toMatchObject({ ok: true, checked: 1 });
  });

  it("S4 SRV-5: the cut its own deletion left is remembered", async () => {
    const app = await activityApp(entries);
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await app.db.selectFrom("audit_chain_check").selectAll().execute()).toEqual([]);
    await app.db
      .insertInto("param")
      .values({ id: "audit.years", value_e4: 30_000, updated_at: "2026-01-01T00:00:00.000Z" })
      .execute();
    await run(app, "2026-12-17T15:00:00.000Z");
    const head = await app.db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
    expect(await app.db.selectFrom("audit_chain_check").select(["cut_seq", "cut_hash"]).execute()).toEqual([
      { cut_seq: head.pruned_seq, cut_hash: head.pruned_hash },
    ]);
  });

  it("S4 SRV-6: years read from outside the range (0) count as the initial 10 and delete nothing that young", async () => {
    const app = await activityApp(entries);
    await app.db
      .insertInto("param")
      .values({ id: "audit.years", value_e4: 0, updated_at: "2020-01-01T00:00:00.000Z" })
      .execute();
    await run(app, "2026-12-16T15:00:00.000Z");
    expect(await idsOf(app)).toEqual(["old", "mid", "new"]);
  });

  it("S4 UI-5 SRV-9: a check and a deletion never run at once: the check finds the chain whole", async () => {
    const app = await activityApp([
      ...Array.from({ length: 2200 }, (_, n) => ({ id: `o${n}`, at: "2010-01-01T12:00:00.000Z" })),
      ...Array.from({ length: 200 }, (_, n) => ({ id: `y${n}`, at: "2026-12-16T12:00:00.000Z" })),
    ]);
    // Whichever starts first, the other waits for it: never a deletion in the middle of a check.
    const [, found] = await Promise.all([run(app, "2026-12-16T15:00:00.000Z"), checkChain(app.db)]);
    expect(found.broken).toEqual([]);
    expect(await idsOf(app)).toHaveLength(200);
    const [again] = await Promise.all([checkChain(app.db), run(app, "2026-12-17T15:00:00.000Z")]);
    expect([again.broken, again.check.checked]).toEqual([[], 200]);
  });
});

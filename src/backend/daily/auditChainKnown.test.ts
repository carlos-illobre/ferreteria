// S4 SRV-5 to SRV-8 (RF-AU-13, ADR-0050 §6): the daily check also holds what the app already knew of the chain — its
// head, and the cut its own deletion left — so deleting the last entries or old ones and moving the head or the cut
// shows without rehashing anything; a later change after one already reviewed opens another; a last check dated in
// the future counts as none; and if opening the anomaly fails, the check runs again.
import { describe, expect, it, vi } from "vitest";
import * as anomalies from "@backend/app/openAnomaly";
import { changedOutside, recordApp, run, securityAnomalies } from "./auditChainFixtures";

describe("what the app already knew of the chain (daily)", () => {
  it("S4 SRV-5: the last ones deleted and the head moved back, without rehashing anything, opens it", async () => {
    const app = await recordApp();
    await run(app);
    const second = await app.db
      .selectFrom("audit_entry")
      .select(["seq", "hash"])
      .where("id", "=", "a2")
      .executeTakeFirstOrThrow();
    await app.db.deleteFrom("audit_entry").where("id", "=", "a3").execute();
    await app.db.updateTable("audit_head").set({ seq: second.seq, hash: second.hash }).execute();
    await run(app, "2026-12-23T15:00:00.000Z");
    expect((await securityAnomalies(app)).map(({ what }) => what)).toEqual([
      "Desde la entrada 3 de Actividad",
    ]);
  });

  it("S4 SRV-5: old ones deleted and the cut moved, which the app's own deletion did not do, opens it", async () => {
    const app = await recordApp();
    const first = await app.db
      .selectFrom("audit_entry")
      .select(["seq", "hash"])
      .where("id", "=", "a1")
      .executeTakeFirstOrThrow();
    await app.db.deleteFrom("audit_entry").where("id", "=", "a1").execute();
    await app.db.updateTable("audit_head").set({ pruned_seq: first.seq, pruned_hash: first.hash }).execute();
    await run(app);
    expect((await securityAnomalies(app)).map(({ what }) => what)).toEqual([
      "Desde la entrada 2 de Actividad",
    ]);
  });

  it("S4 SRV-5: the entry the last check saw at the head, changed with its hash, opens it", async () => {
    const app = await recordApp();
    await run(app);
    await app.db
      .updateTable("audit_entry")
      .set({ hash: "f".repeat(64) })
      .where("id", "=", "a3")
      .execute();
    await app.db
      .updateTable("audit_head")
      .set({ hash: "f".repeat(64) })
      .execute();
    await run(app, "2026-12-23T15:00:00.000Z");
    expect((await securityAnomalies(app)).map(({ what }) => what)).toEqual([
      "Desde la entrada 3 de Actividad",
    ]);
  });

  it("S4 SRV-7: after one is reviewed, a later change opens another", async () => {
    const app = await recordApp();
    await changedOutside(app, "a1");
    await run(app);
    await changedOutside(app, "a3");
    await run(app, "2026-12-23T15:00:00.000Z");
    expect((await securityAnomalies(app)).map(({ what }) => what).sort()).toEqual([
      "Desde la entrada 1 de Actividad",
      "Desde la entrada 3 de Actividad",
    ]);
  });

  it("S4 SRV-6: a last check dated in the future counts as none: it checks now", async () => {
    const app = await recordApp();
    await app.db
      .insertInto("audit_chain_check")
      .values({
        id: "chain",
        checked_at: "2126-01-01T00:00:00.000Z",
        checked: 3,
        head_seq: null,
        head_hash: null,
        cut_seq: null,
        cut_hash: null,
      })
      .execute();
    await changedOutside(app, "a2");
    await run(app);
    expect(await securityAnomalies(app)).toHaveLength(1);
  });

  it("S4 SRV-8: if opening the anomaly fails, the check is not taken as done and runs again", async () => {
    const app = await recordApp();
    await changedOutside(app, "a2");
    const opening = vi.spyOn(anomalies, "openAnomaly").mockRejectedValueOnce(new Error("disk full"));
    await expect(run(app)).rejects.toThrow("disk full");
    expect(await app.db.selectFrom("audit_chain_check").selectAll().execute()).toEqual([]);
    opening.mockRestore();
    await run(app);
    expect(await securityAnomalies(app)).toHaveLength(1);
  });

  it("S4 SRV-5: the entry the last check saw at the head, deleted alone, opens it", async () => {
    const app = await recordApp();
    await run(app);
    await app.db.deleteFrom("audit_entry").where("id", "=", "a3").execute();
    await run(app, "2026-12-23T15:00:00.000Z");
    expect((await securityAnomalies(app)).map(({ what }) => what)).toEqual([
      "Desde la entrada 3 de Actividad",
    ]);
  });

  it("S4 SRV-5: the cut's hash changed from the one the app's deletion left opens it", async () => {
    const app = await recordApp();
    const cut = { cut_seq: 0, cut_hash: "a".repeat(64) };
    await app.db
      .insertInto("audit_chain_check")
      .values({
        id: "chain",
        checked_at: "1970-01-01T00:00:00.000Z",
        checked: 0,
        head_seq: null,
        head_hash: null,
        ...cut,
      })
      .execute();
    await run(app);
    expect((await securityAnomalies(app)).map(({ what }) => what)).toEqual([
      "Desde la entrada 1 de Actividad",
    ]);
  });
});

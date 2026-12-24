// RF-AU-13, RF-AN-04, RF-AU-02 (ADR-0050 §5 and §6, ADR-0037): every N days the daily task checks the whole chain of
// the activity; an entry changed outside the app opens «Registro cambiado por fuera de la aplicación» once, only for
// whoever holds «Anomalías de seguridad»; a sound chain opens nothing; checking leaves no activity.
import { describe, expect, it, vi } from "vitest";
import * as anomalies from "@backend/app/openAnomaly";
import { holdOnly } from "@backend/app/permissionFixtures";
import { holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { seededApp } from "@backend/app/seededApp";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import type { TestApp } from "@backend/app/testApp";
import { sealEntry } from "@modules/audit/server/sealEntry";
import { dailyTask } from "./auditChain";
import { dailyTasks } from "./dailyTasks";

const run = (app: TestApp, now = "2026-12-16T15:00:00.000Z"): Promise<void> =>
  dailyTask({ db: app.db, clock: () => new Date(now), filesDir: app.filesDir });

const sealed = async (app: TestApp, ids: string[]): Promise<void> => {
  for (const id of ids) {
    const row = {
      id,
      at: "2026-12-15T12:00:00.000Z",
      user_id: app.userId,
      session_ref: null,
      device: "phone",
      ip: null,
    };
    const what = {
      route: "POST /api/sell/charge",
      type: "sell.charged",
      type_group: "Vender",
      device_at: null,
    };
    await sealEntry(app.db, {
      row: { ...row, ...what, reasons: "[]", outcome: "done", outcome_code: null, summary: null },
      changes: [],
      targets: [],
    });
  }
};

const changedOutside = (app: TestApp, id: string) =>
  app.db.updateTable("audit_entry").set({ outcome: "rejected" }).where("id", "=", id).execute();

const securityAnomalies = async (app: TestApp) =>
  (await shownAnomalies(app)).filter(({ title }) => title === "Registro cambiado por fuera de la aplicación");

const recordApp = async (): Promise<TestApp> => {
  const app = await seededApp();
  await sealed(app, ["a1", "a2", "a3"]);
  return app;
};

describe("checking the activity's chain (daily)", () => {
  it("RF-AU-13: a sound chain opens nothing, and the check is remembered", async () => {
    const app = await recordApp();
    await run(app);
    expect(await securityAnomalies(app)).toEqual([]);
    const checked = await app.db.selectFrom("audit_chain_check").selectAll().execute();
    const head = await app.db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
    expect(checked).toEqual([
      {
        id: "chain",
        checked_at: "2026-12-16T15:00:00.000Z",
        checked: 3,
        head_seq: 3,
        head_hash: head.hash,
        cut_seq: null,
        cut_hash: null,
      },
    ]);
  });

  it("RF-AU-13: an entry changed outside the app opens the anomaly once, as D9 drew it", async () => {
    const app = await recordApp();
    await changedOutside(app, "a2");
    await run(app);
    await run(app, "2026-12-23T15:00:00.000Z");
    const shown = await securityAnomalies(app);
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({
      kind: "security",
      what: "Desde la entrada 2 de Actividad",
      fix: "Marcar revisada",
      detail: {
        type: "facts",
        facts: [
          ["Desde la entrada", "2"],
          ["Lo encontró", "La revisión del día"],
        ],
      },
    });
  });

  it("RF-AU-16: it runs every N days (7 unless changed), not every day", async () => {
    const app = await recordApp();
    await run(app);
    await changedOutside(app, "a1");
    await run(app, "2026-12-22T15:00:00.000Z");
    expect(await securityAnomalies(app)).toEqual([]);
    await run(app, "2026-12-23T15:00:00.000Z");
    expect(await securityAnomalies(app)).toHaveLength(1);
  });

  it("RF-AN-04: only whoever holds «Anomalías de seguridad» sees it; the business's permission does not", async () => {
    const app = await recordApp();
    await changedOutside(app, "a3");
    await run(app);
    await holdOnly(app, ["anomalies.view", "anomalies.resolve"]);
    expect(await securityAnomalies(app)).toEqual([]);
    // An exclusive permission comes only with the SuperAdministrador.
    await holdOnlySuperAdmin(app);
    expect(await securityAnomalies(app)).toHaveLength(1);
  });

  it("RF-AU-02: checking leaves no activity", async () => {
    const app = await recordApp();
    await changedOutside(app, "a2");
    await run(app);
    expect(
      (await app.db.selectFrom("audit_entry").select("id").orderBy("seq").execute()).map(({ id }) => id),
    ).toEqual(["a1", "a2", "a3"]);
  });

  it("ADR-0050 §6: it runs before the pruning, never at once with it", () => {
    const order = Object.keys(dailyTasks);
    expect(order.indexOf("./auditChain.ts")).toBeLessThan(order.indexOf("./pruneAudit.ts"));
  });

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

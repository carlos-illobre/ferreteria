// RF-AU-13, RF-AN-04, RF-AU-02 (ADR-0050 §5 and §6, ADR-0037): every N days the daily task checks the whole chain of
// the activity; an entry changed outside the app opens «Registro cambiado por fuera de la aplicación» once, only for
// whoever holds «Anomalías de seguridad»; a sound chain opens nothing; checking leaves no activity.
import { describe, expect, it } from "vitest";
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
    const checked = await app.db
      .selectFrom("param")
      .select(["value_e4", "updated_at"])
      .where("id", "=", "audit.chainChecked")
      .execute();
    expect(checked).toEqual([{ value_e4: 30_000, updated_at: "2026-12-16T15:00:00.000Z" }]);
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
});

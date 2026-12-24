// RF-AU-13, RF-AN-04, RF-AU-02 (ADR-0050 §5 and §6, ADR-0037): every N days the daily task checks the whole chain of
// the activity; an entry changed outside the app opens «Registro cambiado por fuera de la aplicación» once, only for
// whoever holds «Anomalías de seguridad»; a sound chain opens nothing; checking leaves no activity.
import { describe, expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { changedOutside, recordApp, run, securityAnomalies } from "./auditChainFixtures";
import { dailyTasks } from "./dailyTasks";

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
});

// Tests only (ADR-0046): a record of three entries for the daily check of the activity's chain, the check run at a
// given instant, an entry changed from outside and the anomalies it opened as Anomalías shows them.
import { seededApp } from "@backend/app/seededApp";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import type { TestApp } from "@backend/app/testApp";
import type { Anomaly } from "@shared/anomalies/types";
import { sealEntry } from "@modules/audit/server/sealEntry";
import { dailyTask } from "./auditChain";

export const run = (app: TestApp, now = "2026-12-16T15:00:00.000Z"): Promise<void> =>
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

export const changedOutside = async (app: TestApp, id: string): Promise<void> => {
  await app.db.updateTable("audit_entry").set({ outcome: "rejected" }).where("id", "=", id).execute();
};

export const securityAnomalies = async (app: TestApp): Promise<Anomaly[]> =>
  (await shownAnomalies(app)).filter(({ title }) => title === "Registro cambiado por fuera de la aplicación");

export const recordApp = async (): Promise<TestApp> => {
  const app = await seededApp();
  await sealed(app, ["a1", "a2", "a3"]);
  return app;
};

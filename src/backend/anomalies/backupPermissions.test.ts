// RF-AN-04, RF-US-29, RF-CF-13 (ADR-0052 §1, plan C17): only who holds backups.manage sees the anomalies of the copies,
// in the list and in the count, and reviewing one asks to confirm who acts; for anyone else they do not exist.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { seededApp } from "@backend/app/seededApp";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import type { TestApp } from "@backend/app/testApp";
import { addAnomaly } from "./anomaliesFixtures";

const lateOrder = {
  type: "lateOrder",
  subject: "P-0045",
  data: { supplier: "Proveedor de prueba", expectedOn: "2026-12-10" },
} as const;

const world = async (): Promise<{ app: TestApp; copies: string; business: string }> => {
  const app = await seededApp();
  const copies = await addAnomaly(app, { type: "backupDriveCut", subject: "Copias", data: {} });
  return { app, copies, business: await addAnomaly(app, lateOrder) };
};

const review = async (app: TestApp, id: string): Promise<[number, string | undefined]> => {
  const response = await app.request(
    "/api/anomalies/resolve",
    postJson({ id, way: "main", comment: "Lo volví a conectar." }),
  );
  return [response.status, ((await response.json()) as { code?: string }).code];
};
const openCount = async (app: TestApp): Promise<unknown> => (await app.request("/api/anomalies/open")).json();

describe("RF-AN-04: the anomalies of the copies", () => {
  it("RF-AN-04: the SuperAdministrador sees them; reviewing asks to confirm, not the business's", async () => {
    const { app, copies, business } = await world();
    await holdOnlySuperAdmin(app);
    const modes = (await shownAnomalies(app)).map(({ id, reviewMode }) => [id, reviewMode]);
    expect(Object.fromEntries(modes)).toEqual({ [copies]: "confirm", [business]: undefined });
    expect(await openCount(app)).toEqual({ open: 2 });
    expect(await review(app, copies)).toEqual([403, "confirm_needed"]);
    expect((await shownAnomalies(app)).find(({ id }) => id === copies)?.review).toBeNull();
    await confirmedNow(app);
    expect(await review(app, copies)).toEqual([200, undefined]);
    expect(await openCount(app)).toEqual({ open: 1 });
  });

  it("RF-AN-04: with every other permission of Anomalías, neither the list, the count nor a review knows of them", async () => {
    const { app, copies, business } = await world();
    await holdOnly(app, ["anomalies.view", "anomalies.resolve", "anomalies.errors", "params.edit"]);
    await confirmedNow(app);
    expect((await shownAnomalies(app)).map(({ id }) => id)).toEqual([business]);
    expect(await openCount(app)).toEqual({ open: 1 });
    expect(await review(app, copies)).toEqual([404, "anomaly_not_found"]);
  });
});

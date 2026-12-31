// RF-AN-04, RF-RE-02, RF-US-29 (ADR-0052 §1): each person sees only the kinds of their permissions, in every place of
// the server that shows them: the list, the count and Reportes. Reviewing them: reviewPermissions.test.ts.
import { describe, expect, it } from "vitest";
import type { AnomaliesData, Anomaly } from "@shared/anomalies/types";
import { holdOnly } from "@backend/app/permissionFixtures";
import { holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import type { TestApp } from "@backend/app/testApp";
import { addGeneric, world } from "./anomalyPermissionsFixtures";

const errors = "anomalies.errors";

const json = async (app: TestApp, path: string): Promise<[number, unknown]> => {
  const response = await app.request(path);
  return [response.status, await response.json()];
};
const list = async (app: TestApp): Promise<Anomaly[]> =>
  ((await json(app, "/api/anomalies/anomalies"))[1] as AnomaliesData).anomalies;
const openCount = async (app: TestApp): Promise<unknown> => (await json(app, "/api/anomalies/open"))[1];
const today = async (app: TestApp): Promise<object> =>
  ((await json(app, "/api/reports/reports"))[1] as { today: object }).today;

describe("RF-AN-04: what each person sees", () => {
  it.each([
    [["anomalies.view"], "business"],
    [[errors], "error"],
  ] as const)("RF-AN-04: with %s, the list and the count have only its kind", async (permissions, own) => {
    const { app, ...anomalies } = await world();
    await holdOnly(app, [...permissions]);
    const [status, body] = await json(app, "/api/anomalies/anomalies");
    expect([status, (body as AnomaliesData).anomalies.map(({ id }) => id)]).toEqual([200, [anomalies[own]]]);
    for (const other of Object.values(anomalies).filter((id) => id !== anomalies[own]))
      expect(JSON.stringify(body)).not.toContain(other);
    expect(await openCount(app)).toEqual({ open: 1 });
  });

  it("RF-AN-04: security, only with the SuperAdministrador; an Administrador sees the business's and the administrative ones", async () => {
    const { app, business, error, suspicious } = await world();
    const seen = async (): Promise<string[]> => (await list(app)).map(({ id }) => id).sort();
    await holdOnlySuperAdmin(app);
    expect(await seen()).toEqual([business, error, suspicious].sort());
    await app.db
      .updateTable("user_role")
      .set({ role_id: "admin" })
      .where("user_id", "=", app.userId)
      .execute();
    expect(await seen()).toEqual([business, error].sort());
    expect(await openCount(app)).toEqual({ open: 2 });
  });

  it("RF-AN-04: with every permission, all of them", async () => {
    const { app } = await world();
    expect(await list(app)).toHaveLength(3);
    expect(await openCount(app)).toEqual({ open: 3 });
  });

  it("RF-AN-04: without any permission that sees a kind, neither the list nor the count (403)", async () => {
    const { app } = await world();
    await holdOnly(app, ["sell.charge", "reports.view"]);
    for (const path of ["/api/anomalies/anomalies", "/api/anomalies/open"])
      expect(await json(app, path)).toMatchObject([403, { code: "no_permission" }]);
  });

  it("RF-RE-02 RF-AN-04: Reportes counts only the kinds the person sees; seeing none, the number is not sent", async () => {
    const { app } = await world();
    await addGeneric(app, "serverError", "GET /api/login/account");
    expect(await today(app)).toMatchObject({ openAnomalies: 4 });
    await holdOnly(app, ["reports.view", errors]);
    expect(await today(app)).toMatchObject({ openAnomalies: 2 });
    await holdOnly(app, ["reports.view"]);
    expect(await today(app)).not.toHaveProperty("openAnomalies");
  });

  it("RF-AN-04 RF-US-29: each one says how this person reviews it: not at all, confirming who acts, or as always", async () => {
    const { app, business, error, suspicious } = await world();
    const modes = async () =>
      Object.fromEntries((await list(app)).map(({ id, reviewMode }) => [id, reviewMode]));
    expect(await modes()).toEqual({ [business]: undefined, [error]: undefined, [suspicious]: "confirm" });
    await holdOnly(app, ["anomalies.view", errors]);
    expect(await modes()).toEqual({ [business]: "none", [error]: undefined });
  });
});

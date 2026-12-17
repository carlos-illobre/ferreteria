// «Descartar la planilla» through POST /api/anomalies/resolve (CU-03, RF-AN-02, RF-LP-02; ADR-0026 §6).
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { addPendingSheet, addStoredAnomaly, sheetHash } from "./anomaliesFixtures";

const resolve = (app: TestApp, body: unknown): Promise<Response> =>
  app.request("/api/anomalies/resolve", postJson(body));
const commentOf = async ({ db }: TestApp, id: string): Promise<string | null> =>
  (await db.selectFrom("anomaly").select("review_comment").where("id", "=", id).executeTakeFirstOrThrow())
    .review_comment;

describe("discarding a sheet no parser reads (RF-LP-02)", () => {
  it("RF-AN-02: «Descartar la planilla» removes it from Planillas with its file", async () => {
    const app = await seededApp();
    const { anomalyId, sheetId } = await addPendingSheet(app);
    await resolve(app, { id: anomalyId, way: "other", comment: "" });
    expect(
      await app.db.selectFrom("supplier_sheet").select("id").where("id", "=", sheetId).execute(),
    ).toEqual([]);
    expect(existsSync(join(app.filesDir, `${sheetHash}.csv`))).toBe(false);
    expect(await commentOf(app, anomalyId)).toBe("Descartar la planilla");
  });

  it("ADR-0026 §6: the file stays while another sheet names it", async () => {
    const app = await seededApp();
    const { anomalyId } = await addPendingSheet(app);
    await addPendingSheet(app);
    await resolve(app, { id: anomalyId, way: "other", comment: "" });
    expect(existsSync(join(app.filesDir, `${sheetHash}.csv`))).toBe(true);
  });

  it("RF-LP-04: imported meanwhile, it answers 409; its main way is askParser (400)", async () => {
    const app = await seededApp();
    const { anomalyId, sheetId } = await addPendingSheet(app);
    expect((await resolve(app, { id: anomalyId, way: "main", comment: "" })).status).toBe(400);
    await app.db.updateTable("supplier_sheet").set({ state: "current" }).where("id", "=", sheetId).execute();
    expect((await resolve(app, { id: anomalyId, way: "other", comment: "" })).status).toBe(409);
  });

  it("CU-03: with other data, the other way only marks it reviewed", async () => {
    const app = await seededApp();
    const id = await addStoredAnomaly(app, { type: "sheetWithoutParser", subject: "Algo", data: null });
    expect((await resolve(app, { id, way: "other", comment: "" })).status).toBe(200);
  });
});

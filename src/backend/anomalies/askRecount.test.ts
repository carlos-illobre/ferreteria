// «Volver a contar» and «Quedarse con lo contado» through POST /api/anomalies/resolve, and what Inventario suggests
// after (CU-03, CU-11, RF-AN-02, RF-IN-05, RF-IN-13).
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import type { CountScreenData } from "@shared/count/types";
import { addStoredAnomaly, ids } from "./anomaliesFixtures";

const resolve = (app: TestApp, body: unknown): Promise<Response> =>
  app.request("/api/anomalies/resolve", postJson(body));
const suggested = async ({ request }: TestApp): Promise<string[]> =>
  ((await (await request("/api/count/count")).json()) as CountScreenData).suggestions.map(
    ({ productId }) => productId,
  );

const withCountDifference = async (
  data: unknown = { productId: ids.silicone, stockMilli: 12_000, countedMilli: 10_000 },
) => {
  const app = await seededApp();
  const id = await addStoredAnomaly(app, { type: "countDifference", subject: "Silicona", data });
  return { app, id };
};

describe("a count difference (RF-IN-05)", () => {
  it("RF-AN-02, RF-IN-13: «Volver a contar» puts the product first in Inventario until it is counted again", async () => {
    const { app, id } = await withCountDifference();
    expect(await suggested(app)).not.toContain(ids.silicone);
    expect((await resolve(app, { id, way: "other", comment: "" })).status).toBe(200);
    expect((await suggested(app))[0]).toBe(ids.silicone);
    app.setNow("2026-12-16T16:00:00.000Z");
    await app.request("/api/count/save", postJson({ productId: ids.silicone, quantity: 10 }));
    expect(await suggested(app)).not.toContain(ids.silicone);
  });

  it("RF-AN-02: «Quedarse con lo contado» only marks it reviewed", async () => {
    const { app, id } = await withCountDifference();
    await resolve(app, { id, way: "main", comment: "" });
    expect(await suggested(app)).not.toContain(ids.silicone);
  });

  it("RF-AN-02: without the product, «Volver a contar» only marks it reviewed", async () => {
    const { app, id } = await withCountDifference({ stockMilli: 12_000 });
    expect((await resolve(app, { id, way: "other", comment: "" })).status).toBe(200);
    expect(await app.db.selectFrom("recount").selectAll().execute()).toEqual([]);
  });
});

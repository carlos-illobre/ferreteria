// The anomalies a sale opens (CU-09, RF-PR-10, RF-AN-01, RF-AN-03): they never stop the charge.
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { ChargeLine } from "@shared/sell/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { ids, line, sale } from "./sellFixtures";

const anomalies = ({ db }: TestApp) =>
  db
    .selectFrom("anomaly")
    // The cash register the sale opened is told apart: cashAlone.test.ts.
    .where("type", "!=", "cashAutoOpened")
    .select(["type", "subject", "data", "origin_id", "user_id"])
    .orderBy("type")
    .execute();
const shownOfSale = async (app: TestApp) => (await shownAnomalies(app)).filter(({ kind }) => kind !== "cash");
const chargeLines = async (app: TestApp, lines: ChargeLine[]): Promise<string> => {
  const response = await app.request("/api/sell/charge", postJson(sale(lines)));
  expect(response.status).toBe(200);
  return ((await response.json()) as { saleId: string }).saleId;
};
const setParam = async ({ db }: TestApp, id: string, valueE4: number): Promise<void> => {
  await db
    .insertInto("param")
    .values({ id, value_e4: valueE4, updated_at: "2026-12-16T15:00:00.000Z" })
    .execute();
};

describe("anomalies of a sale", () => {
  it("RF-PR-10: a manual price farther than the threshold from the suggested one opens one", async () => {
    const app = await seededApp();
    // Suggested at 50 %: 17 097,48; 30 000 is 75 % above (threshold 30 %).
    const saleId = await chargeLines(app, [line(ids.wrench, { manualPrice: 30_000 })]);
    expect(await anomalies(app)).toEqual([
      {
        type: "manualPrice",
        subject: 'Llave ajustable profesional 6" serie 700 Cr-V',
        data: JSON.stringify({
          productId: ids.wrench,
          manualPrice: 30_000,
          suggested: 17_097.4815,
          deviation: 75,
        }),
        origin_id: saleId,
        user_id: app.userId,
      },
    ]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownOfSale(app))[0]).toMatchObject({
      title: "Precio manual muy por encima del sugerido",
      detail: { expected: ["Sugerido", "$ 17.097"], found: ["Cobrado", "$ 30.000"] },
    });
  });

  it("RF-PR-10: within the threshold, or without a markup to compare with, none", async () => {
    const app = await seededApp();
    await chargeLines(app, [
      line(ids.wrench, { manualPrice: 20_000 }),
      line(ids.cable, { markup: null, manualPrice: 5000 }),
    ]);
    expect(await anomalies(app)).toEqual([]);
  });

  it("RF-AN-03: a price under the cost opens a sale below cost", async () => {
    const app = await seededApp();
    // The wrench costs 11 398,32 with VAT; at 0 % that is also the suggested price, 3 % away.
    const saleId = await chargeLines(app, [line(ids.wrench, { markup: 0, manualPrice: 11_000 })]);
    expect(await anomalies(app)).toEqual([
      {
        type: "belowCost",
        subject: 'Llave ajustable profesional 6" serie 700 Cr-V',
        data: JSON.stringify({ productId: ids.wrench, unitPrice: 11_000, cost: 11_398.321 }),
        origin_id: saleId,
        user_id: app.userId,
      },
    ]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownOfSale(app))[0]?.detail).toMatchObject({
      expected: ["Costo", "$ 11.398"],
      found: ["Cobrado", "$ 11.000"],
    });
  });

  it("RF-AN-03: under the cost but within its threshold of Administración, none", async () => {
    const app = await seededApp();
    await setParam(app, "belowCost", 50_000);
    await chargeLines(app, [line(ids.wrench, { markup: 0, manualPrice: 11_000 })]);
    expect(await anomalies(app)).toEqual([]);
  });

  it("CU-08: a counted product left below zero opens its anomaly too", async () => {
    const app = await seededApp();
    await chargeLines(app, [line(ids.wrench, { quantity: 4 })]);
    expect((await anomalies(app)).map(({ type }) => type)).toEqual(["negativeStock"]);
    // RF-AN-01: Anomalías says how much is left and opens the product.
    expect((await shownOfSale(app))[0]).toMatchObject({
      title: "Quedó stock en negativo",
      origin: `/product/${ids.wrench}`,
    });
  });
});

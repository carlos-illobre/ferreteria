// Saving a count against the real server (CU-11, RF-IN-04, RF-IN-05, RF-IN-02, RF-AN-03; ADR-0028 §6).
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { ids } from "./countFixtures";

const save = (app: TestApp, body: unknown, headers: Record<string, string> = {}): Promise<Response> =>
  app.request("/api/count/save", postJson(body, headers));
const product = ({ db }: TestApp, id: string) =>
  db
    .selectFrom("product")
    .select(["stock_milli", "is_counted", "catalog_version"])
    .where("id", "=", id)
    .executeTakeFirstOrThrow();
const anomalies = ({ db }: TestApp) =>
  db.selectFrom("anomaly").select(["type", "subject", "data", "user_id"]).execute();
const counts = ({ db }: TestApp, id: string) =>
  db
    .selectFrom("stock_movement")
    .select(["kind", "quantity_milli", "stock_after_milli", "user_id"])
    .where("product_id", "=", id)
    .execute();

describe("saving a count", () => {
  it("RF-IN-02: the first count sets the stock, makes the product counted and opens no anomaly", async () => {
    const app = await seededApp();
    const response = await save(app, { productId: ids.tape, quantity: 4 });
    expect(await response.json()).toEqual({ version: 2 });
    expect(await product(app, ids.tape)).toEqual({ stock_milli: 4000, is_counted: 1, catalog_version: 2 });
    expect(await counts(app, ids.tape)).toEqual([
      { kind: "count", quantity_milli: 4000, stock_after_milli: 4000, user_id: app.userId },
    ]);
    expect(await anomalies(app)).toEqual([]);
  });

  it("RF-IN-05: a counted product counted with another quantity is corrected and opens an anomaly", async () => {
    const app = await seededApp();
    await save(app, { productId: ids.contactCement, quantity: 5 });
    expect((await product(app, ids.contactCement)).stock_milli).toBe(5000);
    expect(await anomalies(app)).toEqual([
      {
        type: "countDifference",
        subject: "Cemento de contacto Fixnova 250 cc",
        data: JSON.stringify({ productId: ids.contactCement, stockMilli: 7000, countedMilli: 5000 }),
        user_id: app.userId,
      },
    ]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(app))[0]?.detail).toMatchObject({
      expected: ["Según el sistema", "7 un."],
      found: ["Contado", "5 un."],
    });
  });

  it("RF-IN-04: what is sold by the metre is counted with decimals; the same quantity opens nothing", async () => {
    const app = await seededApp();
    await save(app, { productId: ids.cable, quantity: 85.5 });
    await save(app, { productId: ids.cable, quantity: 84.25 });
    expect((await product(app, ids.cable)).stock_milli).toBe(84_250);
    expect((await anomalies(app)).map(({ type }) => type)).toEqual(["countDifference"]);
  });

  it("RF-AN-03: a difference under the threshold of Administración is corrected without an anomaly", async () => {
    const app = await seededApp();
    await app.request("/api/admin/params", postJson({ values: { countDiff: 3 } }));
    await save(app, { productId: ids.silicone, quantity: 10 });
    expect((await product(app, ids.silicone)).stock_milli).toBe(10_000);
    expect(await anomalies(app)).toEqual([]);
    await save(app, { productId: ids.silicone, quantity: 13 });
    expect(await anomalies(app)).toHaveLength(1);
  });

  it("CU-11: a product that does not exist answers 404; a negative or missing quantity, 400", async () => {
    const app = await seededApp();
    const statuses = await Promise.all(
      [
        { productId: "nope", quantity: 1 },
        { productId: ids.tape, quantity: -1 },
        { productId: ids.tape, quantity: 1_000_000 },
        { productId: ids.tape },
      ].map(async (body) => (await save(app, body)).status),
    );
    expect(statuses).toEqual([404, 400, 400, 400]);
    expect((await product(app, ids.tape)).is_counted).toBe(0);
  });

  it("ADR-0028 §6: the same Idempotency-Key counts once and answers the same", async () => {
    const app = await seededApp();
    const key = { "Idempotency-Key": "count-1" };
    const first = await save(app, { productId: ids.contactCement, quantity: 2 }, key);
    const again = await save(app, { productId: ids.contactCement, quantity: 2 }, key);
    expect(await again.json()).toEqual(await first.json());
    expect(await counts(app, ids.contactCement)).toHaveLength(2);
    expect(await anomalies(app)).toHaveLength(1);
  });
});

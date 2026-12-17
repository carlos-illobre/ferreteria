// What a product's own screen saves (CU-08, RF-IN-06, RF-IN-07, RF-IN-08, RF-IN-12; ADR-0028 §6, ADR-0029 §3):
// where it is and its minimum, and units written off with their reason.
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { fileOf, ids } from "./productFixtures";

const place = { productId: ids.wrench, location: " Pasillo 2 · Estante C ", minStock: 4 };
const writeOff = { productId: ids.wrench, quantity: 1, reason: "Rota" };

const stockOf = async ({ db }: TestApp, id = ids.wrench) =>
  (await db.selectFrom("product").select("stock_milli").where("id", "=", id).executeTakeFirstOrThrow())
    .stock_milli;
const writeOffs = ({ db }: TestApp) =>
  db
    .selectFrom("stock_movement")
    .select(["product_id", "quantity_milli", "write_off_reason", "reason_text"])
    .where("kind", "=", "writeOff")
    .execute();

describe("where it is and its minimum (RF-IN-06, RF-IN-07)", () => {
  it("RF-IN-06, RF-IN-07: both are saved and the screen shows them", async () => {
    const app = await seededApp();
    const response = await app.request("/api/product/place", postJson(place));
    expect(await response.json()).toEqual({ location: "Pasillo 2 · Estante C", minStock: 4 });
    expect(await fileOf(app, ids.wrench)).toMatchObject({
      file: { location: "Pasillo 2 · Estante C", minStock: 4 },
    });
  });

  it("RF-IN-06, RF-IN-07: both are optional: empty or none leaves it without them («Deshacer»)", async () => {
    const app = await seededApp();
    await app.request("/api/product/place", postJson(place));
    await app.request(
      "/api/product/place",
      postJson({ productId: ids.wrench, location: "  ", minStock: null }),
    );
    expect(await fileOf(app, ids.wrench)).toMatchObject({ file: { location: null, minStock: null } });
  });

  it.each([
    ["a minimum below zero", { ...place, minStock: -1 }, 400],
    ["a product that does not exist", { ...place, productId: "nope" }, 404],
  ])("CU-08: %s is not saved", async (_, body, status) => {
    const app = await seededApp();
    expect((await app.request("/api/product/place", postJson(body))).status).toBe(status);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is saved once", async () => {
    const app = await seededApp();
    const key = { "Idempotency-Key": "place-1" };
    await app.request("/api/product/place", postJson(place, key));
    await app.request("/api/product/place", postJson({ ...place, location: null }));
    await app.request("/api/product/place", postJson(place, key));
    expect(await fileOf(app, ids.wrench)).toMatchObject({ file: { location: null } });
  });
});

describe("a write-off (RF-IN-08, RF-IN-12)", () => {
  it.each([
    { reason: "Rota", saved: { write_off_reason: "breakage", reason_text: null } },
    { reason: "Vencida", saved: { write_off_reason: "expired", reason_text: null } },
    { reason: "Uso interno", saved: { write_off_reason: "ownUse", reason_text: null } },
    {
      reason: " Muestra para un cliente ",
      saved: { write_off_reason: "other", reason_text: "Muestra para un cliente" },
    },
  ])(
    "RF-IN-08, RF-IN-12: «$reason» takes the units out of the stock with its reason",
    async ({ reason, saved }) => {
      const app = await seededApp();
      const response = await app.request(
        "/api/product/writeOff",
        postJson({ ...writeOff, quantity: 1.5, reason }),
      );
      expect(await response.json()).toEqual({ version: 2 });
      expect(await stockOf(app)).toBe(1500);
      expect(await writeOffs(app)).toEqual([{ product_id: ids.wrench, quantity_milli: -1500, ...saved }]);
    },
  );

  it("CU-08: the movement says who did it; a counted product left below zero opens its anomaly", async () => {
    const app = await seededApp();
    await app.request("/api/product/writeOff", postJson({ ...writeOff, quantity: 5 }));
    const movement = await app.db
      .selectFrom("stock_movement")
      .select("user_id")
      .where("kind", "=", "writeOff")
      .executeTakeFirstOrThrow();
    const anomalies = await app.db.selectFrom("anomaly").select("type").execute();
    expect([movement.user_id, anomalies]).toEqual([app.userId, [{ type: "negativeStock" }]]);
  });

  it("RF-IN-02: a product never counted moves too, without an anomaly", async () => {
    const app = await seededApp();
    await app.request("/api/product/writeOff", postJson({ ...writeOff, productId: ids.tape }));
    expect([await stockOf(app, ids.tape), await app.db.selectFrom("anomaly").selectAll().execute()]).toEqual([
      -1000,
      [],
    ]);
  });

  it.each([
    ["no units", { ...writeOff, quantity: 0 }, 400],
    ["no reason («Otro» without its text)", { ...writeOff, reason: "  " }, 400],
    ["a product that does not exist", { ...writeOff, productId: "nope" }, 404],
  ])("RF-IN-08, RF-IN-12: %s is not saved", async (_, body, status) => {
    const app = await seededApp();
    expect((await app.request("/api/product/writeOff", postJson(body))).status).toBe(status);
    expect(await writeOffs(app)).toEqual([]);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, the units go out once", async () => {
    const app = await seededApp();
    const key = { "Idempotency-Key": "write-off-1" };
    await app.request("/api/product/writeOff", postJson(writeOff, key));
    await app.request("/api/product/writeOff", postJson(writeOff, key));
    expect(await stockOf(app)).toBe(2000);
  });
});

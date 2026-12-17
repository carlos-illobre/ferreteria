// The % chosen for a product in Productos or in its own screen (RF-PR-02, RF-PR-03; ADR-0028 §6, ADR-0029 §3):
// remembered for it and preselected next time, every device told.
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { CatalogChanges } from "@shared/catalog/types";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { fileOf, ids } from "./productFixtures";

const chosen = { productId: ids.wrench, markup: 50 };
const lastMarkupOf = async (app: TestApp): Promise<unknown> =>
  ((await fileOf(app, ids.wrench)) as { file: { product: { lastMarkup: unknown } } }).file.product.lastMarkup;

describe("the % chosen (RF-PR-02)", () => {
  it("RF-PR-02: it is remembered for the product and the devices' catalog gets it", async () => {
    const app = await seededApp();
    const response = await app.request("/api/product/markup", postJson(chosen));
    expect(await response.json()).toEqual({ version: 2 });
    expect(await lastMarkupOf(app)).toBe(50);
    const changes = (await (await app.request("/api/catalog/changes?since=1")).json()) as CatalogChanges;
    expect(changes.rows.map(({ id, lastMarkup }) => [id, lastMarkup])).toEqual([[ids.wrench, 50]]);
  });

  it("RF-PR-02: the last choice wins", async () => {
    const app = await seededApp();
    await app.request("/api/product/markup", postJson(chosen));
    await app.request("/api/product/markup", postJson({ ...chosen, markup: 200 }));
    expect(await lastMarkupOf(app)).toBe(200);
  });

  it.each([
    ["a % below zero", { ...chosen, markup: -25 }, 400],
    ["no %", { productId: ids.wrench }, 400],
    ["a product that does not exist", { ...chosen, productId: "nope" }, 404],
  ])("RF-PR-03: %s is not saved: the product keeps none", async (_, body, status) => {
    const app = await seededApp();
    expect((await app.request("/api/product/markup", postJson(body))).status).toBe(status);
    expect(await lastMarkupOf(app)).toBeNull();
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is saved once", async () => {
    const app = await seededApp();
    const key = { "Idempotency-Key": "markup-1" };
    await app.request("/api/product/markup", postJson(chosen, key));
    await app.request("/api/product/markup", postJson({ ...chosen, markup: 100 }));
    expect(await (await app.request("/api/product/markup", postJson(chosen, key))).json()).toEqual({
      version: 2,
    });
    expect(await lastMarkupOf(app)).toBe(100);
  });
});

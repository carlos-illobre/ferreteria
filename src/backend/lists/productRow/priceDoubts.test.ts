// RF-LP-24: «Está mal»: whoever sees a product's row says its price is wrong, and somebody settles it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import type { PriceDoubt } from "@shared/lists/productRowTypes";
import { idOf, imported, list, rowNow } from "./productRowFixtures";
import type { ShippedRecipe } from "../shippedRecipes";
import { postJson, type ListsApp } from "../testLists";

const { shippedRecipes } = vi.hoisted(() => ({ shippedRecipes: [] as ShippedRecipe[] }));
vi.mock("../shippedRecipes", () => ({ shippedRecipes }));

afterEach(() => void shippedRecipes.splice(0));

describe("«Está mal» (RF-LP-24)", { timeout: 30_000 }, () => {
  const report = (app: ListsApp, body: object): Promise<Response> =>
    app.request("/api/lists/priceDoubt", postJson(body));

  it("RF-LP-24: it opens one anomaly, marks the product everywhere, and somebody settles it", async () => {
    const app = await imported(list);
    const productId = await idOf(app, "A2");
    const doubt = (await (await report(app, { productId, note: "Dice 25" })).json()) as PriceDoubt;
    expect(doubt).toEqual({ by: "Alguien", when: "Hoy, 12:00", note: "Dice 25" });
    await report(app, { productId });
    expect(await shownAnomalies(app)).toMatchObject([
      {
        title: "Avisaron que un precio está mal",
        what: "Pinza",
        detail: {
          note: "Dice 25",
          facts: [
            ["Proveedor", "ERPA"],
            ["Precio de lista", "$ 20"],
            ["Fila", "3 de «Precios»"],
          ],
        },
      },
    ]);
    const file = await (await app.request(`/api/product/file?id=${productId}`)).json();
    expect(file).toMatchObject({ file: { product: { isPriceDoubted: true } } });
    expect((await rowNow(app, "A2")).doubt?.note).toBe("Dice 25");
    const settle = { productId, result: "right" };
    const settled = await app.request("/api/lists/settleDoubt", postJson(settle));
    expect(await settled.json()).toMatchObject({ state: "found", doubt: null });
    expect((await app.request("/api/lists/settleDoubt", postJson(settle))).status).toBe(409);
    expect(await app.db.selectFrom("anomaly").select("closed_at").execute()).toEqual([
      { closed_at: "2026-12-16T15:00:00.000Z" },
    ]);
    expect((await shownEntries(app.db)).slice(-4).map(({ text }) => text)).toEqual([
      "Avisó que el precio de Pinza está mal",
      "Avisó que el precio de Pinza está mal",
      "Resolvió el precio en duda de Pinza",
      "Resolvió el precio en duda de Pinza",
    ]);
  });

  it("RF-LP-24: «Corregido» only when its price is another one by now", async () => {
    const app = await imported(list);
    const productId = await idOf(app, "A2");
    await report(app, { productId });
    const settle = (): Promise<Response> =>
      app.request("/api/lists/settleDoubt", postJson({ productId, result: "corrected" }));
    const refused = await settle();
    expect([refused.status, await refused.json()]).toMatchObject([409, { code: "price_unchanged" }]);
    expect((await rowNow(app, "A2")).doubt).not.toBeNull();
    await app.db.updateTable("product").set({ list_price_e4: 250_000 }).where("id", "=", productId).execute();
    expect((await settle()).status).toBe(200);
  });

  it("RF-LP-24: of a product without a row nor a price; of one there is not, 404", async () => {
    const app = await imported(list);
    const productId = await idOf(app, "A2");
    const gone = { list_row: null, list_sheet: null, list_price_e4: null };
    await app.db.updateTable("product").set(gone).where("id", "=", productId).execute();
    await report(app, { productId });
    const [shown] = await shownAnomalies(app);
    expect(shown?.detail).toMatchObject({
      note: "No dijo por qué.",
      facts: [
        ["Proveedor", "ERPA"],
        ["Precio de lista", "Sin precio"],
      ],
    });
    expect((await report(app, { productId: "otro" })).status).toBe(404);
  });

  it("RF-LP-24: whoever sells may say it, but not settle it", async () => {
    const app = await imported(list);
    const productId = await idOf(app, "A2");
    await holdOnly(app, ["sell.charge"]);
    expect((await report(app, { productId })).status).toBe(200);
    expect(
      (await app.request("/api/lists/settleDoubt", postJson({ productId, result: "right" }))).status,
    ).toBe(403);
  });
});

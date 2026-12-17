// A compact row of the catalog the devices keep (ADR-0029 §1): what the finders show and price with.
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { CatalogChanges, CatalogRow } from "@shared/catalog/types";
import { seededApp } from "@backend/app/seededApp";
import { addCurrentSheet, addOrder, addProvisional, ids, provisionalId, suppliers } from "./catalogFixtures";

const rowOf = async ({ request }: TestApp, id: string): Promise<CatalogRow | undefined> =>
  ((await (await request("/api/catalog/changes?since=0")).json()) as CatalogChanges).rows.find(
    (row) => row.id === id,
  );

describe("a compact row (ADR-0029 §1)", () => {
  it("RF-VE-01, RF-VE-10, RF-PR-08, RF-LP-18: what the finders show and price with", async () => {
    const app = await seededApp();
    await addCurrentSheet(app, suppliers.erpa);
    await addOrder(app, {
      number: 1,
      status: "sent",
      sentDay: "2026-12-10",
      discountE2: 1000,
      lineDiscountE2: null,
    });
    await addOrder(app, {
      number: 2,
      status: "sent",
      sentDay: "2026-12-14",
      discountE2: 1000,
      lineDiscountE2: 1500,
    });
    await addOrder(app, {
      number: 3,
      status: "draft",
      sentDay: null,
      discountE2: 3000,
      lineDiscountE2: null,
    });
    await app.db
      .insertInto("product_barcode")
      .values({
        code: "7790000000017",
        product_id: ids.wrench,
        is_from_list: 0,
        created_at: "2026-12-16T15:00:00.000Z",
      })
      .execute();
    expect(await rowOf(app, ids.wrench)).toEqual({
      id: ids.wrench,
      name: 'Llave ajustable profesional 6" serie 700 Cr-V',
      brand: "Bulit",
      presentation: "Blister",
      supplier: "ERPA",
      code: "PZA AJ P6",
      barcode: "7790000000017",
      barcodes: ["7790000000017", "7798456777991"],
      listPrice: 9420.1,
      listIncludesVat: false,
      listDate: "del 14/12",
      quantityNote: null,
      vatRate: 21,
      lastOrderDiscount: 15,
      lastMarkup: null,
      unit: null,
      saleStep: null,
      stock: 3,
      isCounted: true,
      isDiscontinued: false,
      status: "listed",
      supplierSuggestedPrice: null,
      lastManualPrice: null,
      photoUrl: null,
      thumbUrl: null,
      searchText: 'llave ajustable profesional 6" serie 700 cr-v bulit pza aj p6 blister',
    });
  });

  it("RF-PR-08: the order's discount when its line has none; nothing ordered, none", async () => {
    const app = await seededApp();
    await addOrder(app, {
      number: 1,
      status: "sent",
      sentDay: "2026-12-10",
      discountE2: 1000,
      lineDiscountE2: null,
    });
    expect((await rowOf(app, ids.wrench))?.lastOrderDiscount).toBe(10);
    expect((await rowOf(app, ids.tape))?.lastOrderDiscount).toBeNull();
  });

  it("RF-IN-02, RF-LP-14: never counted, no stock; a discontinued product says so", async () => {
    const app = await seededApp();
    await app.db.updateTable("product").set({ status: "discontinued" }).where("id", "=", ids.tape).execute();
    expect(await rowOf(app, ids.tape)).toMatchObject({ stock: null, isCounted: false, isDiscontinued: true });
  });

  it("RF-CO-08 RF-PR-09: a provisional product, with no code, brand nor price, dated when it came; the supplier's suggested price apart", async () => {
    const app = await seededApp();
    await addProvisional(app);
    expect(await rowOf(app, provisionalId)).toMatchObject({
      brand: "",
      presentation: "",
      code: "",
      barcode: null,
      barcodes: [],
      listPrice: 0,
      listIncludesVat: true,
      listDate: "del 10/12",
      vatRate: 10.5,
      lastMarkup: 50,
      stock: 2.5,
      supplierSuggestedPrice: 1500,
      status: "provisional",
    });
  });

  it("RF-VE-07, ADR-0029 §1: a product's own sale step travels in its row; without one, null", async () => {
    const app = await seededApp();
    await app.db.updateTable("product").set({ sale_step_milli: 250 }).where("id", "=", ids.cable).execute();
    expect([(await rowOf(app, ids.cable))?.saleStep, (await rowOf(app, ids.tape))?.saleStep]).toEqual([
      0.25,
      null,
    ]);
  });
});

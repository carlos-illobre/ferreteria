// A product's own screen against the real server (CU-06, CU-07, CU-08, P-03): all that is known of it, its
// price as the catalog prices it, and how its list price changed month by month (RF-LP-07).
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { ProductScreenData } from "@shared/product/types";
import { seededApp } from "@backend/app/seededApp";
import { addLists, addManualPrice, addOrder, fileOf, ids } from "./productFixtures";

const screenOf = async (
  id: string,
  prepare?: (app: TestApp) => Promise<unknown>,
): Promise<ProductScreenData> => {
  const app = await seededApp();
  await prepare?.(app);
  return (await fileOf(app, id)) as ProductScreenData;
};

describe("a product's own screen (CU-06, CU-07, CU-08)", () => {
  it("CU-06, RF-IN-02, RF-VE-10: what its list says, its stock, codes and when it was counted", async () => {
    const { file, markups } = await screenOf(ids.wrench);
    expect(file).toMatchObject({
      shortName: 'Llave ajustable profesional 6" serie 700 Cr-V',
      status: "listed",
      countedAt: "16/12, 12:00",
      listSheet: null,
      barcodes: [{ code: "7798456777991", isFromList: true }],
      location: null,
      minStock: null,
      product: { supplier: "ERPA", code: "PZA AJ P6", listPrice: 9420.1, stock: 3, isCounted: true },
    });
    expect(markups).toEqual([300, 200, 100, 50, 25]);
  });

  it.each(["nope", ""])("CU-06: a product that does not exist answers null («%s»)", async (id) => {
    expect(await screenOf(id)).toBeNull();
  });

  it("RF-IN-02: never counted, its stock is unknown and it says so", async () => {
    const { file } = await screenOf(ids.tape);
    expect([file.countedAt, file.product.stock, file.product.isCounted]).toEqual([null, null, false]);
  });

  it("RF-IN-06, RF-IN-07, RF-VE-10: its place, its minimum and the code associated first", async () => {
    const { file } = await screenOf(ids.wrench, async ({ db }) => {
      await db
        .updateTable("product")
        .set({ location: "Pasillo 2", min_stock_milli: 4000, list_sheet: "Herramientas" })
        .where("id", "=", ids.wrench)
        .execute();
      await db
        .insertInto("product_barcode")
        .values({
          code: "111",
          product_id: ids.wrench,
          is_from_list: 0,
          created_at: "2026-12-16T15:00:00.000Z",
        })
        .execute();
    });
    expect(file).toMatchObject({
      location: "Pasillo 2",
      minStock: 4,
      listSheet: "Herramientas",
      barcodes: [
        { code: "7798456777991", isFromList: true },
        { code: "111", isFromList: false },
      ],
      product: { barcode: "111" },
    });
  });

  it.each([
    { name: "never sold: no markup preselected", markupE2: null, markup: null },
    { name: "the markup of its last sale is preselected", markupE2: 5000, markup: 50 },
  ])("RF-PR-02, RF-PR-03: $name", async ({ markupE2, markup }) => {
    const { file } = await screenOf(ids.wrench, ({ db }) =>
      db.updateTable("product").set({ last_markup_e2: markupE2 }).where("id", "=", ids.wrench).execute(),
    );
    expect(file.product.lastMarkup).toBe(markup);
  });

  it.each([
    { name: "its line's first", lineE2: 800, discount: 8 },
    { name: "else the order's", lineE2: null, discount: 5 },
  ])("RF-PR-04, RF-PR-08: the base's origin: the discount of the last order sent, $name", async (last) => {
    const { file } = await screenOf(ids.wrench, async ({ db }) => {
      await addOrder(db, { id: "order-1", sentDay: "2026-11-02", orderE2: 1000, lineE2: 300 });
      await addOrder(db, { id: "order-2", sentDay: "2026-12-02", orderE2: 500, lineE2: last.lineE2 });
    });
    expect(file.product.lastOrderDiscount).toBe(last.discount);
  });

  it("RF-PR-05, RF-PR-10: the last price typed by hand, its day and who typed it", async () => {
    const { file } = await screenOf(ids.wrench, async ({ db }) => {
      await addManualPrice(db, "2026-11-20T15:00:00.000Z", 15000);
      await addManualPrice(db, "2026-11-28T15:00:00.000Z", 17000);
    });
    expect(file.product.lastManualPrice).toEqual({ price: 17000, date: "28/11", by: "usuario2@ejemplo.com" });
  });

  it("RF-LP-07: the list price at the end of each month since it came in; the last bar is today's list", async () => {
    const { file } = await screenOf(ids.wrench, ({ db }) =>
      addLists(db, [
        { day: "2026-10-05", before: null, now: 8000 },
        { day: "2026-10-20", before: 8000, now: 8500 },
        { day: "2026-11-04", before: 8500, now: 8990 },
        { day: "2026-12-10", before: 8990, now: null },
      ]),
    );
    expect(file.priceHistory).toEqual([
      { month: "Oct", price: 8500 },
      { month: "Nov", price: 8990 },
      { month: "Dic", price: 9420.1 },
    ]);
  });

  it("RF-LP-07: in the lists for over a year: twelve months, the oldest at the price before its first change", async () => {
    const { file } = await screenOf(ids.wrench, ({ db }) =>
      addLists(db, [{ day: "2026-06-03", before: 5000, now: 6000 }]),
    );
    expect(file.priceHistory.map(({ month, price }) => `${month} ${price}`)).toEqual([
      ...["Ene", "Feb", "Mar", "Abr", "May"].map((month) => `${month} 5000`),
      ...["Jun", "Jul", "Ago", "Sep", "Oct", "Nov"].map((month) => `${month} 6000`),
      "Dic 9420.1",
    ]);
  });

  it("RF-LP-07: without lists that changed it, its price since the month it came in", async () => {
    const { file } = await screenOf(ids.wrench, ({ db }) =>
      db
        .updateTable("product")
        .set({ created_at: "2026-11-10T15:00:00.000Z" })
        .where("id", "=", ids.wrench)
        .execute(),
    );
    expect(file.priceHistory).toEqual([
      { month: "Nov", price: 9420.1 },
      { month: "Dic", price: 9420.1 },
    ]);
  });

  it("RF-PR-08, RF-CO-08: a provisional product read without a price has no history", async () => {
    const { file } = await screenOf(ids.wrench, ({ db }) =>
      db.updateTable("product").set({ list_price_e4: null }).where("id", "=", ids.wrench).execute(),
    );
    expect(file.priceHistory).toEqual([]);
  });
});

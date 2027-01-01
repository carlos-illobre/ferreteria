// Reading a delivery note's photo against the real server (CU-13 steps 1–2, CU-18, RF-CO-02, RF-CO-07, RF-CO-08,
// RF-IN-09; ADR-0034 §4): what it says linked to the supplier, its products and its open order.
import { afterEach, describe, expect, it, vi } from "vitest";
import { reader } from "@backend/reading/reader";
import { inventedDocuments } from "@backend/reading/mocks/inventedDocuments";
import type { DeliveryNoteReading } from "@shared/receive/deliveryNoteReadingSchema";
import { receiveApp, receiveIds } from "./receiveFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

const readWith = (change: Partial<DeliveryNoteReading>): void => {
  vi.spyOn(reader, "read").mockResolvedValueOnce({
    output: { ...inventedDocuments.deliveryNote, ...change },
    costUsdE6: 1000,
  });
};

const screws = {
  productId: receiveIds.screws,
  readText: "Tornillo autoperforante 8x1 (x100)",
  provisionalName: null,
  shortName: "tornillo",
  isFeminine: false,
  quantity: 2,
  unitsPerPack: 1,
  price: 4500,
  orderedQuantity: 3,
  orderPrice: 4500,
  ...{ match: null, options: [] },
};

describe("POST /api/receive/read", () => {
  it("RF-CO-02 RF-CO-07 RF-CO-08 RF-IN-09: the supplier, its products by code and what its order awaits", async () => {
    const app = await receiveApp();
    const { readingId, document, spend } = await app.readNote();
    expect([readingId, spend, app.files()]).toEqual([
      expect.any(String),
      "ok",
      [expect.stringMatching(/\.webp$/)],
    ]);
    expect(document).toEqual({
      supplier: "Proveedor de prueba",
      number: "R 0001-00001234",
      date: "2026-12-16",
      takenAt: "16/12, 12:00",
      lines: [
        screws,
        {
          ...{ productId: receiveIds.tape, readText: "Cinta aisladora 20 m negra", provisionalName: null },
          ...{ shortName: "cinta", isFeminine: true, quantity: 10, unitsPerPack: 10, price: 1200 },
          ...{ orderedQuantity: 10, orderPrice: 1080, match: null, options: [] },
        },
        {
          ...{ productId: null, readText: "Llave térmica 2x16 A", provisionalName: "Llave térmica 2x16 A" },
          ...{ shortName: "llave", isFeminine: true, quantity: 1, unitsPerPack: 1, price: 0 },
          ...{ orderedQuantity: 0, orderPrice: null, match: null, options: [] },
        },
      ],
      invoice: { number: "A 0001-00005678", total: 33015, dueDate: "2027-01-15" },
    });
  });

  it.each([
    [
      "RF-CO-07: an ordered product the note does not bring follows with nothing arrived",
      "1001",
      receiveIds.tape,
      10,
    ],
    ["RF-IN-09: and one bought by the unit", "1002", receiveIds.screws, 1],
  ])("%s", async (...[, code, missingId, unitsPerPack]) => {
    readWith({ lines: [{ code, text: "Leído", quantity: 1, price: 1 }] });
    const app = await receiveApp();
    const [, missing] = (await app.readNote()).document.lines;
    expect(missing).toMatchObject({ productId: missingId, readText: "", quantity: 0, unitsPerPack });
  });

  it("RF-CO-07: what an earlier receiving brought is no longer awaited; without an order, nothing is", async () => {
    const app = await receiveApp();
    await app.db.updateTable("purchase_order_line").set({ received_milli: 2000 }).execute();
    expect((await app.readNote()).document.lines.map(({ orderedQuantity }) => orderedQuantity)).toEqual([
      1, 8, 0,
    ]);
    await app.db.updateTable("purchase_order").set({ status: "received" }).execute();
    expect((await app.readNote()).document.lines.map(({ orderedQuantity }) => orderedQuantity)).toEqual([
      null,
      null,
      null,
    ]);
  });

  it.each([
    [
      "ADR-0034: a supplier not in the list is left for the user to pick, every line provisional",
      "Otro S.A.",
    ],
    ["ADR-0034: and one that could not be read", null],
  ])("%s", async (_, supplier) => {
    readWith({ supplier });
    const { document } = await (await receiveApp()).readNote();
    expect(document.supplier).toBe("");
    expect(document.lines.map(({ productId, orderedQuantity }) => [productId, orderedQuantity])).toEqual([
      [null, null],
      [null, null],
      [null, null],
    ]);
  });

  it("ADR-0034 §4: a code read that is a product's barcode finds it", async () => {
    readWith({ lines: [{ code: "7790000000011", text: "Leído", quantity: 1, price: 1 }] });
    const app = await receiveApp();
    const barcode = {
      code: "7790000000011",
      product_id: receiveIds.tape,
      is_from_list: 0 as const,
      created_at: "2026-12-16",
    };
    await app.db.insertInto("product_barcode").values(barcode).execute();
    expect((await app.readNote()).document.lines[0]?.productId).toBe(receiveIds.tape);
  });

  it("CU-13: what could not be read: the number blank, today, nothing arrived and no invoice to hand", async () => {
    readWith({
      number: null,
      date: null,
      lines: [{ code: "1001", text: "Tornillo", quantity: null, price: null }],
      invoice: { number: "A 1", total: null, dueDate: "2027-01-15" },
    });
    const { document } = await (await receiveApp()).readNote();
    expect([document.number, document.date, document.invoice]).toEqual(["", "2026-12-16", null]);
    expect(document.lines[0]).toMatchObject({ productId: receiveIds.screws, quantity: 0, price: 0 });
  });

  it("RF-CO-10 RF-CO-07: with no code, the one like it comes to be checked, with what its order awaits", async () => {
    readWith({ lines: [{ code: null, text: "TORN. AUTOPERF 8X1", quantity: 2, price: 4500 }] });
    const app = await receiveApp();
    await app.db
      .updateTable("product")
      .set({ brand: "Fixnova" })
      .where("id", "=", receiveIds.screws)
      .execute();
    const [line] = (await app.readNote()).document.lines;
    expect(line).toMatchObject({ productId: receiveIds.screws, match: "likely", orderedQuantity: 3 });
    expect(line?.options).toEqual([
      {
        ...{
          productId: receiveIds.screws,
          name: "Tornillo autoperforante 8x1 (x100)",
          brand: "Fixnova",
          code: "1001",
        },
        ...{ shortName: "tornillo", isFeminine: false, unitsPerPack: 1, isDiscontinued: false },
        ...{ orderedQuantity: 3, orderPrice: 4500 },
      },
    ]);
  });
});

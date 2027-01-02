// The harness of the Planillas tests (ADR-0046): made-up recipes over a CSV whose first cell names the format, and the real
// server to upload a sheet and import it. The tests ship the recipes they want (vi.mock of ./shippedRecipes), so no real
// supplier's list is needed.
import type { ImportAnswer, ImportSheet, ListsData } from "@shared/lists/types";
import { testApp, type TestApp } from "@backend/app/testApp";
import { rememberShipped } from "./recipeStore";
import { shippedRecipes, type ShippedRecipe } from "./shippedRecipes";

type Cell = string | number;
// code, name, price in pesos; then optional: barcode, quantity note, offer price, offer's last day.
export type TestRow = [string, string, number, string?, string?, number?, string?];

export interface ListsApp extends TestApp {
  // Uploads the sheet and imports it; isWithVat answers the VAT question.
  importSheet: (
    rows: Cell[][],
    init?: { fileName?: string; isWithVat?: boolean | null },
  ) => Promise<ImportAnswer>;
  upload: (bytes: Uint8Array) => Promise<Response>;
}

export const csvOf = (rows: Cell[][]): Uint8Array =>
  new TextEncoder().encode(rows.map((row) => row.join(",")).join("\n"));

// A sheet of format `format`: its first row names it, the others are products.
export const sheetOf = (format: string, rows: TestRow[]): Cell[][] => [
  [format, "Código"],
  ...(rows as Cell[][]),
];

// Recognises the sheets whose first cell is its id; a row without a numeric price is not read.
export const testRecipe = (
  id: string,
  supplier: string,
  isWithVat: boolean | null = false,
): ShippedRecipe => ({
  formatId: id,
  columns: [id, "Código"],
  recipe: {
    version: 1,
    supplier,
    isWithVat,
    blocks: [
      {
        header: { titles: [id] },
        fields: {
          code: { column: { place: 1 } },
          name: { column: { place: 2 } },
          price: { from: { column: { place: 3 } } },
          barcodes: [{ column: { place: 4 } }],
          quantityNote: { column: { place: 5 } },
          offer: { price: { from: { column: { place: 6 } } }, until: { column: { place: 7 } } },
          vatRate: { from: { constant: 21 } },
        },
      },
    ],
  },
});

export const postJson = (body: unknown): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json" },
});

export const listsApp = async (): Promise<ListsApp> => {
  const app = await testApp();
  await rememberShipped(app.db, shippedRecipes, new Date("2026-12-16T15:00:00.000Z"));
  const upload = (bytes: Uint8Array): Promise<Response> =>
    app.request("/api/lists/sheet", { method: "POST", body: bytes, headers: { "Content-Type": "text/csv" } });
  return {
    ...app,
    upload,
    importSheet: async (rows, { fileName = "lista.csv", isWithVat = null } = {}) => {
      const { file } = (await (await upload(csvOf(rows))).json()) as { file: string };
      const sheet: ImportSheet = { file, fileName, isWithVat };
      return (await app.request("/api/lists/import", postJson(sheet))).json() as Promise<ImportAnswer>;
    },
  };
};

// The first list of the tests, and the next one: L1 and L2 rise, L5 falls, L4 is new and L3 is gone.
export const firstRows: TestRow[] = [
  ["L1", "Llave acética 13 mm", 100, "7790001"],
  ["L2", "Pinza universal", 200],
  ["L3", "Sierra copa", 300],
];
export const secondRows: TestRow[] = [
  ["L1", "Llave acética 13 mm", 110, "7790001"],
  ["L2", "Pinza universal", 230],
  ["L4", "Nivel 40 cm", 400],
  ["L5", "Martillo", 45],
];

export const listed = async ({ request }: TestApp): Promise<ListsData> =>
  (await request("/api/lists/lists")).json() as Promise<ListsData>;

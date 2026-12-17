// The harness of the Planillas tests (ADR-0046): made-up parsers over a CSV whose first cell names the format,
// and the real server to upload a sheet and import it. The tests register the parsers they want (vi.mock of
// ./parsers), so no real supplier's list is needed.
import type { ImportAnswer, ImportSheet, ListsData } from "@shared/lists/types";
import { toE4 } from "@shared/units/toE4";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { ParsedList } from "./parsedList";
import type { SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "./parserContract";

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

// SheetJS reads a CSV date as the spreadsheet's day number.
const isoOfSerial = (serial: number): string =>
  new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000).toISOString().slice(0, 10);

const productOf = ([
  code,
  name,
  price,
  barcode,
  note,
  offer,
  until,
]: Cell[]): ParsedList["products"][number] => ({
  code: String(code),
  name: String(name),
  brand: null,
  presentation: null,
  barcodes: barcode ? [String(barcode)] : [],
  unitsPerPack: null,
  listPriceE4: toE4(Number(price)),
  supplierPriceE4: null,
  vatRateE2: 2100,
  quantityNote: note ? String(note) : null,
  offerPriceE4: offer ? toE4(Number(offer)) : null,
  offerUntilDay: until ? isoOfSerial(Number(until)) : null,
  unit: null,
  sheet: "Hoja1",
});

// Recognises the sheets whose first cell is its id; a row without a numeric price is not read.
export const testParser = (
  id: string,
  supplier: string,
  isWithVat: boolean | null = false,
): ParserContract => ({
  id,
  recognize: (book) => book[0]?.rows[0]?.[0] === id,
  parse: (book) => {
    const [sheet] = book as [SheetBook[number]];
    const rows = sheet.rows.slice(1) as Cell[][];
    const read = rows.filter((row) => typeof row[2] === "number");
    return { supplier, isWithVat, products: read.map(productOf), unreadRows: rows.length - read.length };
  },
});

export const postJson = (body: unknown): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json" },
});

export const listsApp = async (): Promise<ListsApp> => {
  const app = await testApp();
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

// The harness of the Planillas tests (ADR-0046): made-up recipes over a CSV whose first cell names the format, and the real
// server to upload a sheet and import it. The tests ship the recipes they want (vi.mock of ./shippedRecipes), so no real
// supplier's list is needed.
import type { SheetPath, SheetQuestion } from "@shared/lists/sheetPathTypes";
import type { ImportAnswer, ImportSheet, ListsData, SupplierList } from "@shared/lists/types";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { Recipe } from "./recipe/recipeTypes";
import { importWait } from "./path/importWait";
import { rememberShipped } from "./recipeStore";
import { shippedRecipes, type ShippedRecipe } from "./shippedRecipes";

type Cell = string | number;
// code, name, price in pesos; then optional: barcode, quantity note, offer price, offer's last day.
export type TestRow = [string, string, number, string?, string?, number?, string?];

export interface SheetSent {
  fileName?: string;
  // What whoever imports says when asked, as it always is with a supplier's first list.
  isWithVat?: boolean;
  // Where the price is, from 0: the third column of these tests' sheets.
  priceColumn?: number;
}

export interface ListsApp extends TestApp {
  // Uploads the sheet, imports it and answers what a first list always asks, and that the products that are gone are so; it stops
  // at any other question (kind received).
  importSheet: (rows: Cell[][], init?: SheetSent) => Promise<ImportAnswer>;
  upload: (bytes: Uint8Array, type?: string) => Promise<Response>;
  // The same with a file as it is.
  importFile: (bytes: Uint8Array, init: SheetSent & { type?: string }) => Promise<ImportAnswer>;
  // The same of the sheet of a path already begun.
  goOn: (path: SheetPath, init?: SheetSent) => Promise<ImportAnswer>;
}

export const csvOf = (rows: Cell[][]): Uint8Array =>
  new TextEncoder().encode(rows.map((row) => row.join(",")).join("\n"));

// A sheet of format `format`: its first row names it, the others are products.
export const sheetOf = (format: string, rows: TestRow[]): Cell[][] => [
  [format, "Código"],
  ...(rows as Cell[][]),
];

const column = (place: number) => ({ column: { place } });

const listRecipe = (id: string, supplier: string, isWithVat: boolean | null): Recipe => ({
  ...{ version: 1, supplier, isWithVat },
  blocks: [
    {
      header: { titles: [id] },
      fields: {
        ...{ code: column(1), name: column(2), price: { from: column(3) }, barcodes: [column(4)] },
        quantityNote: column(5),
        offer: { price: { from: column(6) }, until: column(7) },
        vatRate: { from: { constant: 21 } },
      },
    },
  ],
});

// Recognises the sheets whose first cell is its id, and reads them twice; a row without a numeric price is not read.
export const testRecipe = (
  id: string,
  supplier: string,
  isWithVat: boolean | null = false,
): ShippedRecipe => ({
  ...{ formatId: id, rulings: [] },
  recipe: listRecipe(id, supplier, isWithVat),
  second: listRecipe(id, supplier, isWithVat),
});

export const postJson = (body: unknown): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json" },
});

const jsonOf = async <Body>(answer: Promise<Response>): Promise<Body> =>
  (await answer).json() as Promise<Body>;

// What a careful person says of a sheet of these tests: its price is in the third column. null: nothing they know.
const optionFor = (
  { ask, options, isBeforeImporting }: SheetQuestion,
  { isWithVat, priceColumn = 2 }: SheetSent,
): string | null => {
  const known = [
    { words: "ya no los vende", ids: ["yes"] },
    { words: "incluyen IVA", ids: [isWithVat ? "yes" : "no"] },
    { words: "de cada unidad", ids: ["yes"] },
    { words: "Alguno de estos textos", ids: ["yes"] },
    { words: "Cuánto cuesta", ids: [`cell-${priceColumn}`] },
  ];
  const asked = known.filter(({ words }) => ask.includes(words));
  const ids = asked.filter(({ ids: [id] }) => !isBeforeImporting || id === "yes").flatMap((one) => one.ids);
  return options.find(({ id }) => ids.includes(id))?.id ?? null;
};

const importedAnswer = async (app: TestApp, sheetId: string): Promise<ImportAnswer> => {
  const data = await listed(app);
  const list = data.lists.find((one) => one.sheetId === sheetId) as SupplierList;
  return { kind: "imported", data, list, changedCount: Number(data.lastImport?.changedCount) };
};

export const answer = (app: TestApp, { sheetId, step }: SheetPath, id: string): Promise<SheetPath> => {
  const { question } = step as Extract<typeof step, { kind: "question" }>;
  const body = { sheetId, questionId: question.id, answer: { kind: "option", id } };
  return jsonOf(app.request("/api/lists/answer", postJson(body)));
};

const goOn = async (app: TestApp, begun: SheetPath, init: SheetSent): Promise<ImportAnswer> => {
  let path = begun;
  while (path.step.kind === "question") {
    const option = optionFor(path.step.question, init);
    if (option === null) break;
    path = await answer(app, path, option);
  }
  if (path.step.kind === "imported") return importedAnswer(app, path.sheetId);
  return { kind: "received", data: await listed(app), path };
};

export const listsApp = async (): Promise<ListsApp> => {
  const app = await testApp();
  // The wait after the last answer has its own tests (path/undoAnswer.test.ts).
  importWait.seconds = 0;
  await rememberShipped(app.db, shippedRecipes, new Date("2026-12-16T15:00:00.000Z"));
  const upload: ListsApp["upload"] = (bytes, type = "text/csv") =>
    app.request("/api/lists/sheet", { method: "POST", body: bytes, headers: { "Content-Type": type } });
  const importFile: ListsApp["importFile"] = async (bytes, { fileName = "lista.csv", type, ...init }) => {
    const { file } = await jsonOf<{ file: string }>(upload(bytes, type));
    const sheet: ImportSheet = { file, fileName };
    const begun = await jsonOf<ImportAnswer>(app.request("/api/lists/import", postJson(sheet)));
    return begun.kind === "received" ? goOn(app, begun.path, init) : begun;
  };
  return {
    ...{ ...app, upload, importFile },
    goOn: (path, init = {}) => goOn(app, path, init),
    importSheet: (rows, init = {}) => importFile(csvOf(rows), init),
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

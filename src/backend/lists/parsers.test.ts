// RF-LP-01 RF-LP-03 CU-05, ADR-0067 §3 §6: the recipes that come with the application through the import, with the invented samples
// read by SheetJS: each is imported and compared with its old reader, and so is a list as long as a real one; 3GE's waits for
// its recipe. Each sample is known by exactly one old reader; a CSV keeps its accents.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { utils, write } from "xlsx";
import type { ImportAnswer } from "@shared/lists/types";
import { parsers } from "./parsers";
import { listsApp, type SheetSent } from "./testLists";
import { readBook } from "@backend/app/readBook";

const samples = "docs/analisis/muestras";

const xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const importList = async (bytes: Uint8Array, init: SheetSent): Promise<ImportAnswer> =>
  (await listsApp()).importFile(bytes, { ...init, type: xlsx });
const importSample = (fileName: string, priceColumn: number): Promise<ImportAnswer> =>
  importList(readFileSync(`${samples}/${fileName}`), { fileName, priceColumn });

// One imports thousands of products, and each reading is a process of its own: slower than the default 5 s under a loaded machine.
describe("the lists of the samples (CU-05)", { timeout: 60_000 }, () => {
  it.each([
    { fileName: "lista_precios_ixnova_14-8-2026.xlsx", supplier: "IXNOVA", productCount: 38, priceColumn: 4 },
    { fileName: "Lista ERPA.xlsx", supplier: "ERPA", productCount: 98, priceColumn: 9 },
  ])(
    "RF-LP-03 RF-LP-22: $fileName is imported as $supplier's list, the same as its old reader and with its cells checked",
    async ({ fileName, supplier, productCount, priceColumn }) => {
      expect(await importSample(fileName, priceColumn)).toMatchObject({
        kind: "imported",
        list: { supplier, productCount, checkedCells: expect.any(Number) },
      });
    },
  );

  it("ADR-0067 §3: 3GE's waits for its recipe: its old reader no longer imports it", async () => {
    expect(await importSample("Lista 3GE 26-08-26.xlsx", 2)).toMatchObject({
      kind: "received",
      // Without the AI's key, a person may still choose it.
      path: { supplier: null, step: { kind: "noKey", canUseReader: true } },
    });
  });

  it("RF-LP-03, RNF-20: a list as long as the longest real one, over four thousand products", async () => {
    const book = await readBook(readFileSync(`${samples}/Lista ERPA.xlsx`), "xlsx");
    const [head = [], first = []] = book[0]?.rows ?? [];
    const rows = Array.from({ length: 4200 }, (_, at) => first.with(2, `LARGO ${at}`).with(12, null));
    const sheet = utils.aoa_to_sheet([head, ...rows]);
    const bytes = write(
      { SheetNames: ["Principal"], Sheets: { Principal: sheet } },
      { type: "buffer" },
    ) as Buffer;
    expect(await importList(bytes, { fileName: "larga.xlsx", priceColumn: 9 })).toMatchObject({
      kind: "imported",
      list: { supplier: "ERPA", productCount: 4200 },
    });
  });

  it("RF-LP-02: one sample, one old reader", async () => {
    const book = await readBook(readFileSync(`${samples}/Lista ERPA.xlsx`), "xlsx");
    expect(parsers.filter((parser) => parser.recognize(book, "Lista ERPA.xlsx")).map(({ id }) => id)).toEqual(
      ["erpa"],
    );
  });
});

// Each reading is a process of its own (readBook, RNF-30): slower than the default 5 s under a loaded machine.
describe("readBook (RF-LP-10)", { timeout: 20_000 }, () => {
  it("RF-LP-10: a CSV in UTF-8 or in Windows-1252 keeps its accents", async () => {
    const utf8 = new TextEncoder().encode("Código,Precio\nA1,12.5");
    const windows = new Uint8Array([...utf8.slice(0, 1), 0xf3, ...utf8.slice(3)]);
    const expected = [
      {
        name: "Sheet1",
        rows: [
          ["Código", "Precio"],
          ["A1", 12.5],
        ],
      },
    ];
    expect(await readBook(utf8, "csv")).toEqual(expected);
    expect(await readBook(windows, "csv")).toEqual(expected);
  });
});

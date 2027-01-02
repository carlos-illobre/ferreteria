// RF-LP-01 RF-LP-03 CU-05, ADR-0067 §3 §6: the recipes that come with the application through the import, with the invented samples
// read by SheetJS: each is imported and compared with its old reader, and so is a list as long as a real one; 3GE's waits for
// its recipe. Each sample is known by exactly one old reader; a CSV keeps its accents.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { utils, write } from "xlsx";
import { testApp } from "@backend/app/testApp";
import type { ImportAnswer } from "@shared/lists/types";
import { parsers } from "./parsers";
import { rememberShipped } from "./recipeStore";
import { shippedRecipes } from "./shippedRecipes";
import { readBook } from "@backend/app/readBook";

const samples = "docs/analisis/muestras";

const importList = async (
  bytes: Uint8Array,
  fileName: string,
  isWithVat: boolean | null,
): Promise<ImportAnswer> => {
  const { request, db } = await testApp();
  await rememberShipped(db, shippedRecipes, new Date("2026-12-16T12:00:00.000Z"));
  const sent = await request("/api/lists/sheet", {
    method: "POST",
    body: bytes,
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  });
  const { file } = (await sent.json()) as { file: string };
  const body = JSON.stringify({ file, fileName, isWithVat });
  const imported = await request("/api/lists/import", {
    method: "POST",
    body,
    headers: { "Content-Type": "application/json" },
  });
  return imported.json() as Promise<ImportAnswer>;
};
const importSample = (fileName: string, isWithVat: boolean | null): Promise<ImportAnswer> =>
  importList(readFileSync(`${samples}/${fileName}`), fileName, isWithVat);

// One imports thousands of products, and each reading is a process of its own: slower than the default 5 s under a loaded machine.
describe("the lists of the samples (CU-05)", { timeout: 20_000 }, () => {
  it.each([
    ["lista_precios_ixnova_14-8-2026.xlsx", "IXNOVA", 38],
    ["Lista ERPA.xlsx", "ERPA", 98],
  ])(
    "RF-LP-03: %s is imported as %s's list, the same as its old reader",
    async (fileName, supplier, productCount) => {
      expect(await importSample(fileName, false)).toMatchObject({
        kind: "imported",
        list: { supplier, productCount, control: { productCount, differenceCount: 0, differences: [] } },
      });
    },
  );

  it("ADR-0067 §3: 3GE's waits for its recipe: its old reader no longer imports it", async () => {
    expect(await importSample("Lista 3GE 26-08-26.xlsx", false)).toMatchObject({
      kind: "unread",
      list: { supplier: null, state: "pending" },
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
    expect(await importList(bytes, "larga.xlsx", false)).toMatchObject({
      kind: "imported",
      list: { supplier: "ERPA", productCount: 4200 },
    });
  });

  it("RF-LP-05: IXNOVA's list says its prices are without VAT", async () => {
    const answer = await importSample("lista_precios_ixnova_14-8-2026.xlsx", null);
    expect(answer.kind === "imported" && answer.list.vat).toEqual({
      label: "Sin IVA",
      source: "lo dice la planilla",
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

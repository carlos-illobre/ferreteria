// RF-LP-01 RF-LP-03 CU-05: the registered parsers through the import, with the real samples read by SheetJS: each
// sample is recognised by exactly its own parser and imported; a CSV keeps its accents.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import type { ImportAnswer } from "@shared/lists/types";
import { parsers } from "./parsers";
import { readBook } from "@backend/app/readBook";

const samples = "docs/analisis/muestras";

const importSample = async (fileName: string, isWithVat: boolean | null): Promise<ImportAnswer> => {
  const { request } = await testApp();
  const sent = await request("/api/lists/sheet", {
    method: "POST",
    body: readFileSync(`${samples}/${fileName}`),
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

// Each imports a whole real list (thousands of products): slower than the default 5 s under a loaded machine.
describe("the registered parsers (CU-05)", { timeout: 20_000 }, () => {
  it.each([
    ["Lista 3GE 26-08-26.xlsx", "3GE", 2167],
    ["Lista ERPA.xlsx", "ERPA", 729],
  ])("RF-LP-03: %s is imported as %s's list", async (fileName, supplier, productCount) => {
    expect(await importSample(fileName, false)).toMatchObject({
      kind: "imported",
      list: { supplier, productCount },
    });
  });

  it("RF-LP-05: IXNOVA's list says its prices are without VAT", async () => {
    const answer = await importSample("lista_precios_ixnova_14-8-2026.xlsx", null);
    expect(answer.kind === "imported" && answer.list.vat).toEqual({
      label: "Sin IVA",
      source: "lo dice la planilla",
    });
  });

  it("RF-LP-02: one sample, one parser", async () => {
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

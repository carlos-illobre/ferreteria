// RF-LP-10 RF-LP-03: each supplier's sample saved as a .csv, as Excel does in Spanish, and exported as a web page: its reader
// finds the same products at the same prices as in the .xlsx.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readBook, type SheetBook, type SheetCell } from "@backend/app/readBook";
import type { ParserContract } from "../parserContract";
import { erpa } from "./erpa";
import { ixnova } from "./ixnova";
import { parser3ge } from "./parser3ge";

const written = (cell: SheetCell): string =>
  typeof cell === "number" && !Number.isInteger(cell)
    ? cell.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 6 })
    : String(cell ?? "");
const quoted = (text: string): string => (/[;"\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);
const escaped = (text: string): string => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const formats: [string, (rows: SheetCell[][]) => string][] = [
  ["a .csv", (rows) => rows.map((row) => row.map((cell) => quoted(written(cell))).join(";")).join("\r\n")],
  [
    "a web page",
    (rows) =>
      `<table>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escaped(written(cell))}</td>`).join("")}</tr>`).join("")}</table>`,
  ],
];
// How many products each has: the control table of docs/analisis/muestras/README.md.
const samples: [ParserContract, string, number][] = [
  [erpa, "Lista ERPA.xlsx", 98],
  [ixnova, "lista_precios_ixnova_14-8-2026.xlsx", 38],
  [parser3ge, "Lista 3GE 26-08-26.xlsx", 41],
];

// Each file is read in a process of its own (sheetApart): slower than the default 5 s under a loaded machine.
describe.each(samples)("the sample of $id", { timeout: 40_000 }, (parser, file, count) => {
  it("RF-LP-11, ADR-0025 §1: the column of codes it names is in its header", async () => {
    const book = await readBook(readFileSync(`docs/analisis/muestras/${file}`), "xlsx");
    const [products] = book.filter((sheet) => parser.recognize([sheet], file));
    expect(products?.rows.some((row) => row.includes(parser.codeTitle))).toBe(true);
  });

  it.each(formats)("RF-LP-10: saved as %s gives the same products and prices", async (_, save) => {
    const book = await readBook(readFileSync(`docs/analisis/muestras/${file}`), "xlsx");
    // Only the sheet of the products: a .csv has one, and does not say its name.
    const products = book.find((sheet) => parser.recognize([sheet], file)) as SheetBook[number];
    const [saved] = await readBook(new TextEncoder().encode(save(products.rows)), "csv");
    const list = parser.parse([products], file);
    const again = parser.parse([{ ...products, ...saved, name: products.name }], file);
    expect(list.products).toHaveLength(count);
    expect(again).toEqual(list);
  });
});

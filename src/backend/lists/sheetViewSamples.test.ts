// ADR-0059 §4, RF-VP-08: with every parser registered, each product it reads from its sample is linked to a row of the
// sheet, and to one that has its code. A new parser that makes up its codes fails here: add its sample.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readBook } from "@backend/app/readBook";
import { sheetView, type SheetViewTab } from "@backend/app/sheetView";
import type { SheetTab } from "@shared/lists/sheetTypes";
import { knownSheet } from "./knownSheet";
import type { ParserContract } from "./parserContract";
import { parsers } from "./parsers";

const folder = "docs/analisis/muestras";
const files = readdirSync(folder).filter((name) => name.endsWith(".xlsx"));

const codesOf = async (bytes: Uint8Array, file: string): Promise<string[]> => {
  const book = await readBook(bytes, "xlsx");
  const parser = parsers.find((one) => one.recognize(book, file)) as ParserContract;
  return parser.parse(book, file).products.map(({ code }) => code);
};
// Its first tab, with each code as if it were the product's id.
const seenOf = async (bytes: Uint8Array, codes: string[]): Promise<SheetTab> => {
  const [tab] = await sheetView(bytes, "xlsx");
  return knownSheet(tab as SheetViewTab, new Map(codes.map((code) => [code, code])));
};
const linkedOf = ({ rows }: SheetTab): string[] =>
  rows.flatMap(({ products = [] }) => products.map(({ id }) => id));
const nameHeadOf = ({ rows, head, nameColumn }: SheetTab): string | undefined =>
  rows[head as number]?.cells[nameColumn as number];

describe("the parsers' samples, seen", { timeout: 30_000 }, () => {
  it("ADR-0025 §1: there is a sample for each parser", () => {
    expect(files).toHaveLength(parsers.length);
  });

  it.each(files)("RF-VP-08 RF-VP-09: %s", async (file) => {
    const bytes = readFileSync(`${folder}/${file}`);
    const codes = await codesOf(bytes, file);
    const tab = await seenOf(bytes, codes);
    expect(linkedOf(tab).sort()).toEqual(codes.sort());
    expect(nameHeadOf(tab)).toMatch(/^Descripci[oó]n$/);
  });
});

// Searching in an open sheet (RF-VP-16 to RF-VP-19, RF-VP-26, ADR-0059 §5): what matches, what is marked, where it goes.
import { describe, expect, it } from "vitest";
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { createSheet, type Sheet } from "./createSheet";
import { markedParts } from "./markedParts";
import { matchColumn } from "./matchColumn";
import { sheetTabOptions } from "./sheetTabOptions";
import { columnPlace, scrollToColumn, scrollToMatch } from "./sheetWindow";

const product = (cells: string[], numbers: number[] = []): SheetRow => ({
  n: 1,
  cells,
  numbers,
  products: [{ id: cells[0] ?? "", from: 0, to: 3 }],
});
const list: SheetTab = {
  name: "Lista",
  columns: Array.from({ length: 4 }, (_, at) => ({ at, width: null })),
  rows: [
    { n: 1, cells: ["Código", "Descripción", "Marca", "Precio"], numbers: [] },
    { n: 2, cells: ["Grupo siliconas"], numbers: [] },
    product(["S-1", "Silicona acética blanca", "ACME", "$ 1.234,50"], [3]),
    product(["S-2", "Silicona neutra blanca", "Norte", "980,00"], [3]),
    product(["P-1", "Pinza universal", "ACME", "2.500,00"], [3]),
  ],
  hiddenRows: 0,
  hiddenColumns: 0,
  head: 0,
  nameColumn: 1,
};
const offers: SheetTab = { ...list, name: "Ofertas", rows: list.rows.slice(0, 3) };
const opened = (query = ""): Sheet => {
  const sheet = createSheet({ supplier: "ACME", file: "x.xlsx", when: "25/11", tabs: [list, offers] });
  sheet.search.find(query);
  return sheet;
};
const found = (query: string): number[] => opened(query).search.matches.value;

describe("what matches", () => {
  it("RF-VP-18: every word, in any column, without accents nor capitals", () => {
    expect(found("SILICONA acetica")).toEqual([2]);
    expect(found("blanca norte")).toEqual([3]);
    expect(found("  ")).toEqual([]);
  });

  it("RF-VP-18: a price with its thousands or without them", () => {
    expect(found("1.234,50")).toEqual([2]);
    expect(found("1234,5")).toEqual([2]);
  });

  it("RF-VP-18: a group matches too, the header never", () => {
    expect(found("grupo")).toEqual([1]);
    expect(found("descripcion")).toEqual([]);
  });

  it("RF-VP-19: how many in each tab; the phone says it after the name", () => {
    const sheet = opened("pinza");
    expect(sheetTabOptions(sheet, false)).toEqual([
      { value: "0", label: "Lista", count: 1 },
      { value: "1", label: "Ofertas", count: 0 },
    ]);
    expect(sheetTabOptions(sheet, true).map(({ label }) => label)).toEqual(["Lista (1)", "Ofertas (0)"]);
    expect(sheetTabOptions(opened(), false)[0]).toEqual({ value: "0", label: "Lista" });
  });
});

describe("from one match to the next", () => {
  it("RF-VP-16: the next, the one before, round and round; another search or tab starts at its first", () => {
    const { search, chooseTab } = opened("silicona");
    const after = (by: 1 | -1): number | undefined => {
      search.step(by);
      return search.current.value;
    };
    expect(search.current.value).toBe(1);
    expect([after(1), after(1), after(1), after(-1)]).toEqual([2, 3, 1, 3]);
    chooseTab(1);
    expect(search.matchAt.value).toBe(0);
    search.step(1);
    search.find("acme");
    expect(search.current.value).toBe(2);
  });

  it("RF-VP-16: with no match there is nowhere to go", () => {
    const { search } = opened("martillo");
    search.step(1);
    expect(search.current.value).toBeUndefined();
  });

  it("RF-VP-17: only the rows that match, while something is searched", () => {
    const sheet = opened("silicona");
    sheet.search.isOnlyMatches.value = true;
    expect(sheet.lines.value).toEqual([1, 2, 3]);
    sheet.search.find("");
    expect(sheet.lines.value).toEqual([1, 2, 3, 4]);
  });

  it("RF-VP-26: the arrows come in at the match it is at; without one, they stay where they were", () => {
    const sheet = opened("neutra");
    sheet.enter();
    expect(sheet.cursor.value).toBe(2);
    sheet.search.find("martillo");
    sheet.enter();
    expect(sheet.cursor.value).toBe(2);
  });
});

describe("what is marked", () => {
  const marked = (text: string, words: string[], isNumber = false): string[] =>
    markedParts({ at: 0, span: 1, text, isNumber }, words).flatMap((part) =>
      part.isMarked ? [part.text] : [],
    );

  it("RF-VP-16: each time a word is in the text, as it is written", () => {
    expect(marked("Silicona ACÉTICA silicona", ["silicona", "acet"])).toEqual([
      "Silicona",
      "ACÉT",
      "silicona",
    ]);
    expect(markedParts({ at: 0, span: 1, text: "Pinza", isNumber: false }, ["silicona"])).toEqual([
      { text: "Pinza", isMarked: false },
    ]);
  });

  it("RF-VP-18: a number found without its thousands, whole", () => {
    expect(marked("$ 1.234,50", ["1234"], true)).toEqual(["$ 1.234,50"]);
    expect(marked("1.234", ["1234"])).toEqual([]);
  });

  it("RF-VP-16: a letter written in two pieces moves no mark", () => {
    expect(marked("Aca\u0301 silicona", ["silicona"])).toEqual([]);
  });
});

describe("where a match comes into sight", () => {
  it("RF-VP-16: the first column that has a word; none when the name has it, nor in a group", () => {
    expect(matchColumn(list, 2, ["acme"])).toBe(2);
    expect(matchColumn(list, 2, ["1234"])).toBe(3);
    expect(matchColumn(list, 2, ["acme", "blanca"])).toBeNull();
    expect(matchColumn(list, 1, ["grupo"])).toBeNull();
    const short = { ...list, rows: [product(["S-9"])] };
    expect(matchColumn(short, 0, ["s-9"])).toBe(0);
    const unread = { ...list, head: null, nameColumn: null };
    expect(matchColumn(unread, 2, ["blanca"])).toBe(1);
  });

  it("RF-VP-16: a line out of sight, with some rows over it; one in sight, left there", () => {
    const sight = { above: 1000, height: 520, rowHeight: 36, count: 500 };
    expect(scrollToMatch(100, sight, 40)).toBe(3400);
    expect(scrollToMatch(28, sight, 40)).toBe(808);
    expect(scrollToMatch(35, sight, 40)).toBeNull();
  });

  it("RF-VP-16: a column out of sight, to either side; one in sight, or none, left there", () => {
    const widths = [100, 200, 300];
    expect(columnPlace(widths, 1)).toEqual({ from: 100, to: 300 });
    expect(columnPlace(widths, 3)).toEqual({ from: 600, to: 600 });
    expect(columnPlace(widths, null)).toBeNull();
    const sight = { left: 0, width: 330 };
    expect(scrollToColumn(columnPlace(widths, 2), sight)).toBe(190);
    expect(scrollToColumn(columnPlace(widths, 0), { left: 50, width: 330 })).toBe(0);
    expect(scrollToColumn(columnPlace(widths, 1), sight)).toBeNull();
    expect(scrollToColumn(null, sight)).toBeNull();
  });
});

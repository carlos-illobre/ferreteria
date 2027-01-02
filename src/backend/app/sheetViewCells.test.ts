// RF-VP-14 RF-VP-15, ADR-0059 §2: how each cell is written, whatever its format in the file, and which count as numbers.
import type { CellObject } from "xlsx";
import { describe, expect, it } from "vitest";
import { seenCsv, seenTab, sheetOf } from "./sheetViewFixtures";

// One row per cell: each file is read in a process of its own.
const seenCells = async (
  cells: [value: string | number, format?: string][],
): Promise<[string, boolean][]> => {
  const sheet = sheetOf(cells.map(([value]) => [value, "."]));
  cells.forEach(([, format], at) => {
    if (format) (sheet[`A${at + 1}`] as CellObject).z = format;
  });
  const { rows } = await seenTab(sheet);
  return rows.map(({ cells: [text = ""], numbers }) => [text, numbers.includes(0)]);
};
const instant = 46266 + (8 * 60 + 5) / 1440;

describe("the cells of a sheet", { timeout: 20_000 }, () => {
  it("RF-VP-14: numbers, with the file's format and the point and the comma as here", async () => {
    const cells: [number, string, string][] = [
      [1234.5, "#,##0.00", "1.234,50"],
      [1234567.8, '"$" #,##0.0', "$ 1.234.567,8"],
      [7250.4183, "General", "7250,4183"],
      [0.105, "0.0%", "10,5%"],
      [5, '"U$S." 0.00', "U$S. 5,00"],
      [-12, "0", "-12"],
      [7798234563857, "General", "7798234563857"],
    ];
    const seen = await seenCells(cells.map(([value, format]) => [value, format]));
    expect(seen).toEqual(cells.map(([, , text]) => [text, true]));
  });

  it("RF-VP-14: dates, with the parts their format shows, always in numbers", async () => {
    const formats: [string, string][] = [
      ["m/d/yy", "01/09/2026"],
      ["d-mmm-yy", "01/09/2026"],
      ['[$-2C0A]dddd, d "de" mmmm "de" yyyy', "01/09/2026"],
      ["mmm-yy", "09/2026"],
      ["d-mmm", "01/09"],
      ["m/d/yy h:mm", "01/09/2026 08:05"],
      ["h:mm AM/PM", "08:05"],
      ["mmmm", "09"],
    ];
    const seen = await seenCells(formats.map(([format]) => [instant, format]));
    expect(seen).toEqual(formats.map(([, text]) => [text, false]));
  });

  it("RF-VP-07, S5 UI-3: a text as written, on one line, without marks that turn its direction", async () => {
    expect(await seenCells([["  Pinza \n <b>6\u202E</b>  "]])).toEqual([["Pinza <b>6</b>", false]]);
  });

  it("RF-VP-15: a text that is an amount counts as a number; a code, a size or a barcode, not", async () => {
    const amounts = ["$ 1.234,50", "21%", "1.234", "- 12,5 %", "U$S 30"];
    amounts.push("€ 45,00", "45 €", "USD 5", "ARS 5", "(1.234,50)", "$ (12,5)", "us$ 3");
    const texts = ["0012", "SBD 100", "1/2", "10 x 6 u.", "7798234563857", "(12)", "USB 3", "(1/2)"];
    const seen = await seenCells([...amounts, ...texts].map((text) => [text]));
    expect(seen.map(([, isNumber]) => isNumber)).toEqual([
      ...amounts.map(() => true),
      ...texts.map(() => false),
    ]);
  });

  it("RF-VP-15: in a CSV a whole number counts too, but not one that starts with zero", async () => {
    expect((await seenCsv("1500;0012;x")).rows[0]?.numbers).toEqual([0]);
  });
});

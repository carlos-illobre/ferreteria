// RF-LP-10 RF-LP-22 ADR-0067 §5: the two programs over the same files, the samples and invented ones: what both read alike, and what only one of them
// takes, which is told.
import { describe, expect, it } from "vitest";
import * as xlsx from "xlsx";
import { readBoth, sampleBytes, samples } from "../settle/fileFixtures";
import { otherReading } from "./otherReading";
import { differencesOf, withSheetData } from "./twoReadersFixtures";

type Change = (sheet: xlsx.WorkSheet, book: xlsx.WorkBook) => void;

const bookOf = (rows: unknown[][], change: Change, bookType: "xlsx" | "xls"): Uint8Array => {
  const [book, sheet] = [xlsx.utils.book_new(), xlsx.utils.aoa_to_sheet(rows)];
  xlsx.utils.book_append_sheet(book, sheet, "Lista");
  change(sheet, book);
  return xlsx.write(book, { type: "buffer", bookType, cellStyles: true }) as Uint8Array;
};
const formatted =
  (formats: string[]): Change =>
  (sheet) =>
    formats.forEach((z, c) =>
      Object.assign(sheet[xlsx.utils.encode_cell({ r: 0, c })] as xlsx.CellObject, { z }),
    );

const reading = { timeout: 30_000 };

describe.each(["xlsx", "xls"] as const)("a file both open, .%s (RF-LP-22)", reading, (kind) => {
  const same = async (rows: unknown[][], change: Change = () => undefined): Promise<void> =>
    expect(await differencesOf(bookOf(rows, change, kind), kind)).toEqual([]);

  it("RF-LP-22: amounts, currencies, percentages, dates, zeros in front and barcodes", async () => {
    const shown = [
      "[$U$S] #,##0.00",
      "0.0%",
      "d/m/yyyy",
      "00000",
      "#,##0.0,",
      '"$"#,##0.00_);[Red]\\("$"#,##0.00\\)',
    ];
    await same([[1234.5, 0.21, 46000.25, 101, 1_234_500, -3]], formatted(shown));
    await same([
      ["Código", 7790001234567, 0.1 + 0.2, 1e-7, true],
      ["00101", "  Con   espacios ", "Ñandú", -5, false],
    ]);
  });

  it("RF-LP-22: a book that counts its days from 1904", async () => {
    await same([[46000]], (sheet, book) => {
      formatted(["d/m/yyyy"])(sheet, book);
      book.Workbook = { WBProps: { date1904: true } };
    });
  });

  it("RF-LP-22: merged cells, hidden rows, columns and tabs, and a tab with nothing", async () => {
    await same(
      [
        ["a", "b", "c", "d"],
        [1, 2, 3, 4],
        [5, 6, 7, 8],
      ],
      (sheet, book) => {
        sheet["!merges"] = [{ s: { r: 0, c: 4 }, e: { r: 1, c: 5 } }];
        sheet["!cols"] = [{}, { hidden: true }];
        sheet["!rows"] = [{}, { hidden: true }];
        xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([["z"]]), "Escondida");
        xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([]), "Vacía");
        book.Workbook = { Sheets: [{}, { Hidden: 1 }, {}] as never };
      },
    );
  });
});

describe("files written by hand (RF-LP-22)", reading, () => {
  const cell = (ref: string, inside: string, kind = ""): string => `<c r="${ref}"${kind}>${inside}</c>`;
  const row = (...cells: string[]): string => `<row r="1">${cells.join("")}</row>`;

  it.each([
    [
      "what a formula gave, and one that gave nothing",
      row(cell("A1", "<f>1+1</f><v>2</v>"), cell("B1", "<f>1+1</f>")),
    ],
    [
      "an error, a yes, and a text inside",
      row(
        cell("A1", "<v>#N/A</v>", ' t="e"'),
        cell("B1", "<v>1</v>", ' t="b"'),
        cell("C1", "<is><t>x &amp; y</t></is>", ' t="inlineStr"'),
      ),
    ],
    ["cells that do not say where they are", "<row><c><v>5</v></c><c><v>6</v></c></row>"],
    ["a cell twice", row(cell("A1", "<v>5</v>"), cell("A1", "<v>6</v>"))],
    ["a line break as Excel writes it", row(cell("A1", "<is><t>uno_x000D_\ndos</t></is>", ' t="inlineStr"'))],
  ])("RF-LP-22: both read alike %s", async (_, data) => {
    expect(await differencesOf(withSheetData(data))).toEqual([]);
  });

  it("RF-LP-22: a value left under a merged cell, which nobody sees, is a difference", async () => {
    const merged = '<mergeCells><mergeCell ref="A1:B1"/></mergeCells>';
    const bytes = withSheetData(row(cell("A1", "<v>5</v>"), cell("B1", "<v>6</v>")), merged);
    expect(await differencesOf(bytes)).toEqual([{ tab: "Lista", row: 1, column: 1, one: "6", other: null }]);
  });

  it("RF-LP-10: a number that is none, or a format that is not there: only SheetJS opens it", async () => {
    for (const data of [cell("A1", "<v>12,5</v>"), cell("A1", "<v>5</v>", ' s="99"')])
      expect(await otherReading(withSheetData(row(data)), "xlsx")).toEqual({
        kind: "failed",
        why: "unsupported",
      });
  });

  it.each(["ods", "xlsb"] as const)(
    "RF-LP-10: an .%s with another name is opened only by SheetJS",
    async (bookType) => {
      const bytes = xlsx.write(
        { SheetNames: ["Lista"], Sheets: { Lista: xlsx.utils.aoa_to_sheet([["A1", 5]]) } },
        { type: "buffer", bookType },
      ) as Uint8Array;
      expect(readBoth(bytes).raw[0]?.rows).toHaveLength(1);
      expect(await otherReading(bytes, "xlsx")).toEqual({ kind: "failed", why: "unsupported" });
    },
  );
});

it.each(samples)("RF-LP-22: the sample of $name, the same by both", reading, async (sample) => {
  expect(await differencesOf(sampleBytes(sample))).toEqual([]);
});

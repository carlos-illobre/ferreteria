// RNF-30, ADR-0043 §5: a supplier's sheet is read within its limits. A zip that unpacks past them (a decompression
// bomb) is refused before SheetJS sees it, and the reading runs apart, with its own memory cap and time limit.
import { utils, write, type WorkSheet } from "xlsx";
import { describe, expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { readBook } from "./readBook";
import { sheetLimits } from "./sheetLimits";
import { zipBomb } from "./zipBomb";

const xlsxOf = (rows: (string | number)[][] | WorkSheet, compression = false): Uint8Array => {
  const book = utils.book_new();
  utils.book_append_sheet(book, Array.isArray(rows) ? utils.aoa_to_sheet(rows) : rows, "Hoja1");
  return new Uint8Array(write(book, { type: "buffer", bookType: "xlsx", compression }) as Buffer);
};
const rows = [
  ["Código", "Precio"],
  ["A1", 12.5],
];
const csv = new TextEncoder().encode("Código,Precio\nA1,12.5\nA2,13");

const refused = async (reading: Promise<unknown>): Promise<void> => {
  await expect(reading).rejects.toMatchObject({ status: 422, code: "sheet_unreadable" });
};

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("readBook", { timeout: 20_000 }, () => {
  it.each([
    ["stored", false],
    ["deflated", true],
  ])("RF-LP-10: an .xlsx with its files %s is read", async (_, compression) => {
    expect(await readBook(xlsxOf(rows, compression), "xlsx")).toEqual([{ name: "Hoja1", rows }]);
  });

  it("RNF-30, RF-CF-17: an .xlsx that unpacks to more than sheetUnzippedRatio times its size is refused", async () => {
    const file = zipBomb();
    expect(file.byteLength * securityLimits.sheetUnzippedRatio).toBeLessThan(5_000_000);
    await refused(readBook(file, "xlsx"));
  });

  it("RNF-30: an .xlsx that unpacks past the size limit is refused, even without compression", async () => {
    await refused(readBook(xlsxOf(rows), "xlsx", { ...sheetLimits, unzippedBytes: 100 }));
  });

  it.each([
    ["no zip directory", new Uint8Array(64).fill(0x50, 0, 1)],
    ["a broken entry", xlsxOf(rows).map((byte, at) => (at === 3 ? 0 : byte))],
  ])("RNF-30: an .xlsx with %s is refused", async (_, file) => {
    await refused(readBook(file, "xlsx"));
  });

  it("RNF-30: a reading that needs more memory than its cap is refused", async () => {
    const wide = new TextEncoder().encode(Array.from({ length: 2000 }, () => "1,".repeat(500)).join("\n"));
    const capped = { ...sheetLimits, heapMb: 32 };
    expect(await readBook(csv, "csv", capped)).toHaveLength(1);
    await refused(readBook(wide, "csv", capped));
  });

  it("RNF-30: a reading that takes longer than its limit is stopped", async () => {
    await refused(readBook(csv, "csv", { ...sheetLimits, timeoutMs: 1 }));
  });

  it("RNF-30, RF-CF-17: a sheet of sheetRows is read; one more row is refused", async () => {
    const lines = (count: number): Uint8Array => new TextEncoder().encode("A\n".repeat(count));
    expect((await readBook(lines(securityLimits.sheetRows), "csv"))[0]?.rows).toHaveLength(
      securityLimits.sheetRows,
    );
    await refused(readBook(lines(securityLimits.sheetRows + 1), "csv"));
  });

  it.each([
    ["rows", { rows: 3 }, { rows: 2 }],
    ["cells", { cells: 6 }, { cells: 5 }],
    ["letters", { letters: 22 }, { letters: 21 }],
    ["sheets", { tabs: 1 }, { tabs: 0 }],
  ])("RNF-30: a file of as many %s as the limit is read; one more is refused", async (_, most, fewer) => {
    expect(await readBook(csv, "csv", { ...sheetLimits, ...most })).toHaveLength(1);
    await refused(readBook(csv, "csv", { ...sheetLimits, ...fewer }));
  });

  it("RNF-30: the limits are for all the sheets of the file together", async () => {
    const book = utils.book_new();
    for (const name of ["Uno", "Dos"]) utils.book_append_sheet(book, utils.aoa_to_sheet(rows), name);
    const file = new Uint8Array(write(book, { type: "buffer", bookType: "xlsx" }) as Buffer);
    for (const [limit, together] of Object.entries({ tabs: 2, rows: 4, cells: 8, letters: 34 })) {
      expect(await readBook(file, "xlsx", { ...sheetLimits, [limit]: together })).toHaveLength(2);
      await refused(readBook(file, "xlsx", { ...sheetLimits, [limit]: together - 1 }));
    }
  });

  it("RF-LP-10, RNF-30: the empty cells at the end of a row are no cells, however wide the sheet says it is", async () => {
    const list = Array.from({ length: 200 }, (_, at) => [`A${at}`, at]);
    const colored = utils.aoa_to_sheet(list);
    // One cell in column IV with a color and nothing written, and another with a note.
    utils.sheet_add_aoa(colored, [["nota"]], { origin: "IV7" });
    colored["IV9"] = { t: "z" };
    // Up to IV they would be 51,200.
    const [sheet] = await readBook(xlsxOf(colored), "xlsx", { ...sheetLimits, cells: 1000 });
    expect(sheet?.rows).toHaveLength(200);
    expect(sheet?.rows[0]).toEqual(["A0", 0]);
    expect(sheet?.rows[6]).toEqual(["A6", 6, ...Array.from({ length: 253 }, () => null), "nota"]);
    expect(sheet?.rows[8]).toEqual(["A8", 8]);
  });

  it("RF-LP-10: an empty row, an empty cell between two and an error stay where they were", async () => {
    const sheet = utils.aoa_to_sheet([["a", null, "b"], [], [1, null, null]]);
    sheet["B3"] = { t: "e", v: 0x2a, w: "#N/A" };
    sheet["C1"] = { t: "e", v: 0x2a, w: "#N/A" };
    const [read] = await readBook(xlsxOf(sheet), "xlsx");
    expect(read?.rows).toEqual([["a"], [], [1]]);
    // One that says it starts at C3.
    const lower = utils.sheet_add_aoa(utils.aoa_to_sheet([]), [["a", null, "b"]], { origin: "C3" });
    lower["!ref"] = "C3:E3";
    const [from] = await readBook(xlsxOf(lower), "xlsx");
    expect(from?.rows).toEqual([["a", null, "b"]]);
  });

  it("RNF-30: a long text repeated in every row, small in the file, is refused before the server gets it", async () => {
    const text = "x".repeat(1000);
    const many = Array.from({ length: securityLimits.sheetLetters / 1000 + 1 }, () => [text]);
    await refused(readBook(xlsxOf(many, true), "xlsx", { ...sheetLimits, unzippedRatio: 10_000 }));
  });
});

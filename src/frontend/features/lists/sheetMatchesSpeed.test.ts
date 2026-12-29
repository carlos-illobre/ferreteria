// RF-VP-20, RNF-20 (time.search < 0,1 s): searching in a sheet of 50,000 rows of 15 columns, once its text is ready. CPU
// time of this thread, the fastest of five: a shared runner stretches the clock.
import { describe, expect, it } from "vitest";
import type { SheetTab } from "@shared/lists/sheetTypes";
import { sheetLines } from "./sheetLines";
import { sheetMatches, sheetWords } from "./sheetMatches";

const cellsOf = (row: number): string[] => [
  `Código ${row}`,
  `Tornillo autoperforante punta mecha ${row % 90} x ${row % 31}`,
  ...Array.from({ length: 13 }, (_, at) => `${(row * 7919 + at) % 90}.${100 + at},50`),
];
const tab: SheetTab = {
  name: "Lista",
  columns: Array.from({ length: 15 }, (_, at) => ({ at, width: null })),
  rows: Array.from({ length: 50_000 }, (_, row) => ({ n: row + 1, cells: cellsOf(row), numbers: [2, 3, 4] })),
  hiddenRows: 0,
  hiddenColumns: 0,
  head: null,
  nameColumn: 1,
};

const cpuMs = (work: () => unknown): number => {
  const start = process.cpuUsage();
  work();
  return process.cpuUsage(start).user / 1000;
};

describe("searching in a big sheet", () => {
  it("RF-VP-20: under 100 ms per letter", () => {
    const lines = sheetLines(tab);
    sheetMatches(tab, lines, sheetWords("tornillo"));
    const search = (): unknown => sheetMatches(tab, lines, sheetWords("tornillo 45 x 7 90.101"));
    expect(Math.min(...Array.from({ length: 5 }, () => cpuMs(search)))).toBeLessThan(100);
  });
});

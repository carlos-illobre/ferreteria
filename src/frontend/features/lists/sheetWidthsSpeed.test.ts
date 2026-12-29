// RNF-20, ADR-0059 §6: how wide each column is, in the widest sheet that is opened: 10,000 rows of 200 columns. CPU time of
// this thread, the fastest of three: a shared runner stretches the clock.
import { describe, expect, it } from "vitest";
import type { SheetTab } from "@shared/lists/sheetTypes";
import { sheetWidths } from "./sheetWidths";

const numbers = Array.from({ length: 197 }, (_, at) => at + 3);
const cells = Array.from({ length: 200 }, (_, at) => (at < 3 ? "Tornillo" : "1.234,50"));
const tab: SheetTab = {
  name: "Lista",
  columns: cells.map((_, at) => ({ at, width: null })),
  rows: Array.from({ length: 10_000 }, (_, row) => ({ n: row + 1, cells, numbers })),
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

describe("a very wide sheet", () => {
  it("RNF-20: its widths are known in less than 300 ms", () => {
    expect(Math.min(...Array.from({ length: 3 }, () => cpuMs(() => sheetWidths(tab))))).toBeLessThan(300);
  });
});

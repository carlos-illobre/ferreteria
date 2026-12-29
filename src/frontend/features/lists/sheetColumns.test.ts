// RNF-20, ADR-0059 §5: which columns of a very wide sheet are drawn: the ones in sight, not the two hundred it may have.
import { describe, expect, it } from "vitest";
import { cellsInSight, columnsInSight } from "./sheetColumns";

const wide = Array.from({ length: 200 }, () => 100);
const cellOf = (at: number, span = 1) => ({ at, span, text: "x", isNumber: false });

describe("the columns in sight", () => {
  it("RNF-20: the ones in sight and some more on each side, never past the first nor the last", () => {
    expect(columnsInSight(wide, { left: 0, width: 1000 })).toEqual({ from: 0, to: 13 });
    expect(columnsInSight(wide, { left: 5050, width: 1000 })).toEqual({ from: 47, to: 64 });
    expect(columnsInSight(wide, { left: 19_000, width: 1000 })).toEqual({ from: 187, to: 200 });
  });

  it("RF-VP-07: a list of as many columns as the real ones have is drawn whole", () => {
    expect(columnsInSight(wide.slice(0, 30), { left: 0, width: 300 })).toEqual({ from: 0, to: 30 });
  });

  it("RF-VP-12, RF-VP-13: the names always, and a text that comes from before over the empty cells", () => {
    const cells = [cellOf(0), cellOf(1), cellOf(2, 60), cellOf(62), cellOf(63), cellOf(64)];
    expect(cellsInSight(cells, { from: 47, to: 64 }, 1).map(({ at }) => at)).toEqual([1, 2, 62, 63]);
    expect(cellsInSight(cells, { from: 47, to: 64 }, null).map(({ at }) => at)).toEqual([2, 62, 63]);
  });
});

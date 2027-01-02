// RF-LP-23: the rows with a code in a sheet as it is seen: its titles or, without them, the letters of the columns as the spreadsheet has them.
import { expect, it } from "vitest";
import type { SheetViewTab } from "@backend/app/sheetView";
import { rowsOfCode } from "./rowsOfCode";

const tab = (name: string, rows: string[][], columns = rows[0]?.map((_, at) => at) ?? []): SheetViewTab =>
  ({
    ...{ name, head: null, hiddenColumns: 0 },
    columns: columns.map((at) => ({ at })),
    rows: rows.map((cells, at) => ({ n: at + 1, cells, numbers: [] })),
  }) as never;

const ids = new Map([["A1", "id"]]);

it("RF-LP-23: without titles, its letters; past the Z, two of them", () => {
  const [found] = rowsOfCode(
    [tab("Lista", [["A1", "", "Martillo"]], [0, 1, 27])],
    { code: "A1", tab: "Lista", columns: {} },
    ids,
  );
  expect(found?.cells).toMatchObject([
    { column: 0, title: "Columna A", text: "A1" },
    { column: 27, title: "Columna AB", text: "Martillo" },
  ]);
});

it("RF-LP-23: in its own tab first; not there, in any; a code inside another is not it; a row cut short has nothing", () => {
  const tabs = [tab("Una", [["A1", "x"]]), tab("Otra", [["A12", "y"], ["A1", "z"], []])];
  const asked = { code: "A1", columns: { code: [0] } };
  expect(rowsOfCode(tabs, { ...asked, tab: "Otra" }, ids).map(({ tab: name, row }) => [name, row])).toEqual([
    ["Otra", 2],
  ]);
  expect(rowsOfCode(tabs, { ...asked, tab: "Ninguna" }, ids).map(({ tab: name }) => name)).toContain("Una");
  // Its column is hidden now: it is looked for among the ones there are.
  expect(rowsOfCode(tabs, { ...asked, tab: "Otra", columns: { code: [9] } }, ids)).toHaveLength(1);
});

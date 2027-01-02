// RF-LP-22 ADR-0059 ADR-0067 §8: the supplier's file as a person sees it (sheetView), cell by cell, by its place in the file. What the
// supplier hid is not there.
import type { SheetViewRow, SheetViewTab } from "@backend/app/sheetView";
import type { CellPlace } from "../parsedList";
import { marksIn, type Mark } from "./shownNumbers";

export interface SeenCell {
  // From 0, as in the file.
  column: number;
  text: string;
  isNumber: boolean;
}

// What a cell says, by its place in the file.
export interface SeenCells {
  textAt: (place: CellPlace) => string | null;
  // How the numbers of a column write their decimals.
  marksOf: (place: CellPlace) => Set<Mark>;
}

export interface SeenBook extends SeenCells {
  tabs: SheetViewTab[];
  // null: the row, or its tab, is hidden or is not there.
  rowAt: (tab: string, row: number) => SeenCell[] | null;
}

interface SeenTab {
  places: Map<number, number>;
  columns: number[];
  rows: Map<number, SheetViewRow>;
  marks: Map<number, Set<Mark>>;
}

const tabOf = ({ columns, rows }: SheetViewTab): SeenTab => ({
  places: new Map(columns.map(({ at }, place) => [at, place])),
  columns: columns.map(({ at }) => at),
  rows: new Map(rows.map((row) => [row.n, row])),
  marks: new Map(),
});

const cellsOf = ({ columns }: SeenTab, row: SheetViewRow): SeenCell[] => {
  const numbers = new Set(row.numbers);
  return row.cells.flatMap((text, at) =>
    text === "" ? [] : [{ column: columns[at] as number, text, isNumber: numbers.has(at) }],
  );
};

const textIn = ({ places }: SeenTab, row: SheetViewRow | undefined, column: number): string | null =>
  row?.cells[places.get(column) ?? -1] || null;

const columnMarks = (tab: SeenTab, column: number): Set<Mark> => {
  const known = tab.marks.get(column);
  if (known) return known;
  const marks = marksIn([...tab.rows.values()].flatMap((row) => textIn(tab, row, column) ?? []));
  tab.marks.set(column, marks);
  return marks;
};

export const seenBook = (tabs: SheetViewTab[]): SeenBook => {
  const known = new Map(tabs.map((tab) => [tab.name, tabOf(tab)]));
  const inTab = <Found>(name: string, find: (tab: SeenTab) => Found, none: Found): Found => {
    const tab = known.get(name);
    return tab ? find(tab) : none;
  };
  return {
    tabs,
    rowAt: (name, n) =>
      inTab(
        name,
        (tab) => {
          const row = tab.rows.get(n);
          return row ? cellsOf(tab, row) : null;
        },
        null,
      ),
    textAt: ({ tab: name, row, column }) =>
      inTab(name, (tab) => textIn(tab, tab.rows.get(row), column), null),
    marksOf: ({ tab: name, column }) => inTab(name, (tab) => columnMarks(tab, column), new Set()),
  };
};

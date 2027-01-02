// RF-LP-23 ADR-0067 §8: the rows of a supplier's sheet, as it is seen, that really hold a product's code: looked for each time, never a
// row number that was kept. The file may have been written again, or have the code twice.
import type { SheetViewRow, SheetViewTab } from "@backend/app/sheetView";
import type { RowCell, RowDatum, SupplierRow } from "@shared/lists/productRowTypes";
import type { SheetTab } from "@shared/lists/sheetTypes";
import { knownSheet } from "../knownSheet";
import type { ProductDatum } from "../parsedList";
import { showsCode } from "../seen/shownDatum";
import { sheetCodeColumns } from "../sheetCodeColumns";

export interface CodeToFind {
  code: string;
  // Where the import read it: its tab and the columns of each datum, from 0 as in the file; null: an import of before.
  tab: string | null;
  columns: Partial<Record<ProductDatum, number[]>>;
}

const mostRows = 10;

const withoutZeros = (code: string): string => (/^\d+$/.test(code) ? code.replace(/^0+(?=\d)/, "") : code);

const isCode = (text: string, code: string): boolean =>
  text !== "" &&
  (showsCode([{ text, marks: new Set() }], code) ||
    withoutZeros(text.replaceAll(".", "")) === withoutZeros(code));

// The places of the columns with codes among the visible ones.
const codePlaces = (
  tab: SheetViewTab,
  { tab: name, columns }: CodeToFind,
  ids: ReadonlyMap<string, string>,
): number[] => {
  const known = name === tab.name ? (columns.code ?? []) : [];
  const places = known.map((column) => tab.columns.findIndex(({ at }) => at === column));
  const visible = places.filter((place) => place >= 0);
  return visible.length ? visible : sheetCodeColumns(tab.rows, ids);
};

const shownData: RowDatum[] = ["price", "offer", "vat", "pack", "note", "code", "name"];

const datumOf = ({ columns }: CodeToFind, column: number): RowDatum | null =>
  shownData.find((datum) => columns[datum]?.includes(column)) ?? null;

const letterOf = (column: number): string =>
  (column >= 26 ? letterOf(Math.floor(column / 26) - 1) : "") + String.fromCharCode(65 + (column % 26));

const cellsOf = (tab: SheetTab, row: SheetViewRow, asked: CodeToFind): RowCell[] => {
  const titles = tab.head === null ? undefined : tab.rows[tab.head]?.cells;
  return row.cells.flatMap((text, place) => {
    const column = tab.columns[place]?.at;
    if (text === "" || column === undefined) return [];
    return [
      {
        ...{ column, title: titles?.[place] || `Columna ${letterOf(column)}`, text },
        ...{ isNumber: row.numbers.includes(place), datum: datumOf(asked, column) },
      },
    ];
  });
};

// Its own tab only, when it is known; if its code is not there, every one of them.
export const rowsOfCode = (
  tabs: SheetViewTab[],
  asked: CodeToFind,
  ids: ReadonlyMap<string, string>,
): SupplierRow[] => {
  const inTabs = (some: SheetViewTab[]): SupplierRow[] =>
    some.flatMap((tab) => {
      const places = codePlaces(tab, asked, ids);
      const rows = tab.rows.filter(({ cells }) =>
        places.some((place) => isCode(cells[place] ?? "", asked.code)),
      );
      if (!rows.length) return [];
      const known = knownSheet(tab, ids);
      return rows.map((row) => ({ tab: tab.name, row: row.n, cells: cellsOf(known, row, asked) }));
    });
  const own = inTabs(tabs.filter(({ name }) => name === asked.tab));
  return (own.length ? own : inTabs(tabs)).slice(0, mostRows);
};

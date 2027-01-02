// CU-04 RF-LP-21: the piece of the sheet a question is about, as a person sees it: its header, the row, and the ones around it.
import type { SheetPiece } from "@shared/lists/sheetPathTypes";
import type { CauseCase } from "../settle/causeTypes";
import { titleOver } from "../settle/cellChoice";
import type { Settling } from "../settle/settling";

// Rows before and after it, and the most columns shown.
const around = 2;
const mostColumns = 30;

const headOver = ({ reading }: Settling, tab: string, row: number): number | null => {
  const heads = reading.tables.flatMap(({ sheet, at }) => {
    const head = at + 1 + (sheet.start?.row ?? 0);
    return sheet.name === tab && head < row ? [head] : [];
  });
  return heads.length ? Math.max(...heads) : null;
};

export interface PieceColumns {
  // As the file counts them, from 0.
  marked: number[];
  pointable: number[];
}

export const pieceOf = (
  settling: Settling,
  { tab, row }: CauseCase,
  { marked, pointable }: PieceColumns,
): SheetPiece | null => {
  const { seen } = settling;
  const shown = seen.tabs.find(({ name }) => name === tab);
  if (!shown || row === null) return null;
  const near = shown.rows.filter(({ n, cells }) => Math.abs(n - row) <= around && cells.some(Boolean));
  if (!near.length) return null;
  const width = Math.min(mostColumns, Math.max(...near.map(({ cells }) => cells.length)));
  const columns = shown.columns.slice(0, width).map(({ at }, place) => ({
    at,
    title: titleOver(settling, { tab, row, column: at }) ?? "",
    isNumber: near.some(({ numbers }) => numbers.includes(place)),
  }));
  const placesOf = (own: number[]): number[] =>
    columns.flatMap(({ at }, place) => (own.includes(at) ? [place] : []));
  return {
    ...{ tab, columns, head: headOver(settling, tab, row), onRow: row },
    rows: near.map(({ n, cells }) => ({ row: n, cells: columns.map((_, place) => cells[place] ?? "") })),
    marked: placesOf(marked),
    pointable: placesOf(pointable),
  };
};

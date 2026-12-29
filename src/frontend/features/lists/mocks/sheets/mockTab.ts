// CU-27: what the invented sheets are made of (mocks mode).
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";

export interface MockRow {
  cells: string[];
  numbers?: number[];
  products?: SheetRow["products"];
}

export const mockMoney = (value: number): string =>
  value.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const mockPesos = (value: number): string => `$ ${mockMoney(value)}`;

// Always the same «random» number for a seed, so the pictures never change.
export const mockNoise = (seed: number): number => {
  const wave = Math.sin(seed * 12.9898) * 43758.5453;
  return wave - Math.floor(wave);
};

export const padded = (value: number, size: number): string => String(value).padStart(size, "0");

// first: the number of its first row in the file.
export const mockTab = (
  name: string,
  rows: MockRow[],
  known: { head: number | null; nameColumn: number | null; first?: number },
): SheetTab => ({
  name,
  columns: Array.from({ length: Math.max(0, ...rows.map(({ cells }) => cells.length)) }, (_, at) => ({
    at,
    width: null,
  })),
  rows: rows.map(({ cells, numbers = [], products }, at) => ({
    n: at + (known.first ?? 1),
    cells,
    numbers,
    ...(products?.length ? { products } : {}),
  })),
  hiddenRows: 0,
  hiddenColumns: 0,
  head: known.head,
  nameColumn: known.nameColumn,
});

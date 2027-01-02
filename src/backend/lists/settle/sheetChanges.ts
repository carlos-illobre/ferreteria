// Tests only: how the damaged sheets are written, cell by cell (mutations.ts).
import * as xlsx from "xlsx";
import type { Sample } from "./fileFixtures";

export type Random = () => number;

export interface Target {
  sheet: xlsx.WorkSheet;
  sample: Sample;
  random: Random;
  // The rows of products, from 0.
  rows: number[];
  width: number;
}

export type Mutation = (target: Target) => void;

export const at = (r: number, c: number): string => xlsx.utils.encode_cell({ r, c });
export const cellAt = ({ sheet }: Target, r: number, c: number): xlsx.CellObject | undefined =>
  sheet[at(r, c)] as xlsx.CellObject | undefined;
// undefined: nothing in it.
export const put = ({ sheet }: Target, [r, c]: [number, number], cell: xlsx.CellObject | undefined): void => {
  if (cell) sheet[at(r, c)] = cell;
  else Reflect.deleteProperty(sheet, at(r, c));
};
export const number = (v: number, z?: string): xlsx.CellObject => ({ t: "n", v, ...(z ? { z } : {}) });
export const text = (v: string): xlsx.CellObject => ({ t: "s", v });
export const amountAt = (target: Target, r: number, c: number): number => Number(cellAt(target, r, c)?.v);

export const one = <Item>(random: Random, items: Item[]): Item =>
  items[Math.floor(random() * items.length)] as Item;
export const stretch = ({ rows, random }: Target, length: number): number[] => {
  const from = Math.floor(random() * (rows.length - length));
  return rows.slice(from, from + length);
};
export const lengthOf = ({ random }: Target): number => 3 + Math.floor(random() * 6);

export const grow = (target: Target, by: { rows?: number; columns?: number }): void => {
  const range = xlsx.utils.decode_range(target.sheet["!ref"] as string);
  range.e.r += by.rows ?? 0;
  range.e.c += by.columns ?? 0;
  target.sheet["!ref"] = xlsx.utils.encode_range(range);
};

// Adds rows at the end.
export const append = (target: Target, rows: (xlsx.CellObject | undefined)[][]): void => {
  const { e } = xlsx.utils.decode_range(target.sheet["!ref"] as string);
  grow(target, { rows: rows.length });
  rows.forEach((cells, r) => cells.forEach((cell, c) => put(target, [e.r + 1 + r, c], cell)));
};

export const rowOf = (target: Target, r: number): (xlsx.CellObject | undefined)[] =>
  Array.from({ length: target.width }, (_, c) => cellAt(target, r, c));

// A row more before that one: the ones under it move down.
export const insert = (target: Target, before: number, cells: (xlsx.CellObject | undefined)[]): void => {
  const { e } = xlsx.utils.decode_range(target.sheet["!ref"] as string);
  grow(target, { rows: 1 });
  for (let r = e.r; r >= before; r -= 1)
    for (let c = 0; c <= e.c; c += 1) put(target, [r + 1, c], cellAt(target, r, c));
  for (let c = 0; c <= e.c; c += 1) put(target, [before, c], cells[c]);
};

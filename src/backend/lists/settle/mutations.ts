// Tests only: what may go wrong in a supplier's file, done on purpose to a sample: each mutation changes what the file says, never what
// the supplier charges, so the list has to wait or to be read with the prices it had.
import * as xlsx from "xlsx";
import type { Sample } from "./fileFixtures";

export type Random = () => number;

interface Target {
  sheet: xlsx.WorkSheet;
  sample: Sample;
  random: Random;
  // The rows of products, from 0.
  rows: number[];
  width: number;
}

type Mutation = (target: Target) => void;

const at = (r: number, c: number): string => xlsx.utils.encode_cell({ r, c });
const cellAt = ({ sheet }: Target, r: number, c: number): xlsx.CellObject | undefined =>
  sheet[at(r, c)] as xlsx.CellObject | undefined;
const put = ({ sheet }: Target, r: number, c: number, cell: xlsx.CellObject | undefined): void => {
  if (cell) sheet[at(r, c)] = cell;
  else Reflect.deleteProperty(sheet, at(r, c));
};
const number = (v: number, z?: string): xlsx.CellObject => ({ t: "n", v, ...(z ? { z } : {}) });
const text = (v: string): xlsx.CellObject => ({ t: "s", v });
const amountAt = (target: Target, r: number, c: number): number => Number(cellAt(target, r, c)?.v ?? 0);

const one = <Item>(random: Random, items: Item[]): Item => items[Math.floor(random() * items.length)] as Item;
const stretch = ({ rows, random }: Target, length: number): number[] => {
  const from = Math.floor(random() * (rows.length - length));
  return rows.slice(from, from + length);
};
const lengthOf = ({ random }: Target): number => 3 + Math.floor(random() * 6);

const grow = (target: Target, by: { rows?: number; columns?: number }): void => {
  const range = xlsx.utils.decode_range(target.sheet["!ref"] as string);
  range.e.r += by.rows ?? 0;
  range.e.c += by.columns ?? 0;
  target.sheet["!ref"] = xlsx.utils.encode_range(range);
};

// Adds rows at the end.
const append = (target: Target, rows: (xlsx.CellObject | undefined)[][]): void => {
  const { e } = xlsx.utils.decode_range(target.sheet["!ref"] as string);
  grow(target, { rows: rows.length });
  rows.forEach((cells, r) => cells.forEach((cell, c) => put(target, e.r + 1 + r, c, cell)));
};

const rowOf = (target: Target, r: number): (xlsx.CellObject | undefined)[] =>
  Array.from({ length: target.width }, (_, c) => cellAt(target, r, c));

const currencies = ["[$U$S] #,##0.00", '"US$" #,##0.00', "[$€-407] #,##0.00", '"USD" 0.00'];

export const mutations: Record<string, Mutation> = {
  "another currency in the cell's format": (target) => {
    const { rows, random, sample } = target;
    const z = one(random, currencies);
    for (const r of random() < 0.5 ? rows : [one(random, rows)])
      put(target, r, sample.columns.price, number(amountAt(target, r, sample.columns.price), z));
  },
  "another currency in the title": (target) => {
    const { head, columns } = target.sample;
    put(target, head, columns.price, text(`${String(cellAt(target, head, columns.price)?.v)} U$S`));
  },
  "another currency in a note": (target) =>
    append(target, [[text("Los precios están expresados en dólares estadounidenses")]]),
  "the cells of a row one place to the left": (target) => {
    const { rows, random, sample, width } = target;
    const r = one(random, rows);
    const cells = rowOf(target, r);
    const from = 1 + Math.floor(random() * sample.columns.price);
    for (let c = from; c < width; c += 1) put(target, r, c, cells[c + 1]);
  },
  "the cells of a row one place to the right": (target) => {
    const { rows, random, sample, width } = target;
    const r = one(random, rows);
    const cells = rowOf(target, r);
    const from = 1 + Math.floor(random() * sample.columns.price);
    for (let c = from; c < width; c += 1) put(target, r, c, c === from ? undefined : cells[c - 1]);
  },
  "a code twice with two prices": (target) => {
    const { rows, random, sample } = target;
    const r = one(random, rows);
    const cells = rowOf(target, r);
    cells[sample.columns.price] = number(amountAt(target, r, sample.columns.price) * (1 + random()));
    append(target, [cells]);
  },
  "a code twice, the wrong price first": (target) => {
    const { rows, random, sample } = target;
    const r = one(random, rows.slice(1));
    const before = rows[rows.indexOf(r) - 1] as number;
    for (const c of Array.from({ length: target.width }, (_, column) => column))
      if (c !== sample.columns.price) put(target, before, c, cellAt(target, r, c));
  },
  "two columns changed places under their titles": (target) => {
    const { price, other } = target.sample.columns;
    for (const r of target.rows) {
      const [first, second] = [cellAt(target, r, price), cellAt(target, r, other)];
      put(target, r, price, second);
      put(target, r, other, first);
    }
  },
  "a stretch of prices some rows away": (target) => {
    const { price } = target.sample.columns;
    const rows = stretch(target, lengthOf(target) + 4);
    const by = 1 + Math.floor(target.random() * 2);
    const cells = rows.map((r) => cellAt(target, r, price));
    rows.forEach((r, index) => put(target, r, price, cells[(index + by) % rows.length]));
  },
  "a stretch of prices multiplied": (target) => {
    const { price } = target.sample.columns;
    const by = one(target.random, [10, 100, 1000, 0.1, 0.01]);
    for (const r of stretch(target, lengthOf(target)))
      put(target, r, price, number(amountAt(target, r, price) * by));
  },
  "a price as an ambiguous text": (target) => {
    const { price } = target.sample.columns;
    for (const r of stretch(target, 1 + Math.floor(target.random() * 2)))
      put(target, r, price, text(amountAt(target, r, price).toFixed(3)));
  },
  "every price as an ambiguous text": (target) => {
    const { price } = target.sample.columns;
    for (const r of target.rows) put(target, r, price, text(amountAt(target, r, price).toFixed(3)));
  },
  "a price that is no number": (target) => {
    const { rows, random, sample } = target;
    const words = ["consultar", "-", "s/stock", "1.2.3", "#N/A", "12 a 15"];
    put(target, one(random, rows), sample.columns.price, text(one(random, words)));
  },
  "a negative price": (target) => {
    const { rows, random, sample } = target;
    const r = one(random, rows);
    put(target, r, sample.columns.price, number(-amountAt(target, r, sample.columns.price)));
  },
  "a price without its code": (target) =>
    put(target, one(target.random, target.rows), target.sample.columns.code, undefined),
  "a group of rows missing": (target) => {
    for (const r of stretch(target, 6 + lengthOf(target)))
      for (let c = 0; c < target.width; c += 1) put(target, r, c, undefined);
  },
  "a second table with its columns in another order": (target) => {
    const { head, columns } = target.sample;
    const reordered = [head, ...stretch(target, 4)].map((r) => {
      const cells = rowOf(target, r);
      [cells[columns.price], cells[columns.other]] = [cells[columns.other], cells[columns.price]];
      if (r !== head) cells[columns.code] = text(`NUEVO-${r}`);
      return cells;
    });
    append(target, reordered);
  },
  "a new column with prices": (target) => {
    const { sample, rows, width, random } = target;
    grow(target, { columns: 1 });
    if (random() < 0.5) put(target, sample.head, width, text("Contado"));
    for (const r of rows) put(target, r, width, number(amountAt(target, r, sample.columns.price) * 0.9));
  },
  "the price in a hidden column": ({ sheet, sample }) => {
    sheet["!cols"] = Array.from({ length: sample.columns.price + 1 }, (_, c) =>
      c === sample.columns.price ? { hidden: true } : {},
    );
  },
  "a hidden row": (target) => {
    const facts: xlsx.RowInfo[] = [];
    facts[one(target.random, target.rows)] = { hidden: true };
    target.sheet["!rows"] = facts;
  },
  "every price with VAT in it": (target) => {
    const { price } = target.sample.columns;
    for (const r of target.rows) put(target, r, price, number(amountAt(target, r, price) * 1.21));
  },
  "a price a format shows as another": (target) => {
    const { rows, random, sample } = target;
    const r = one(random, rows);
    put(target, r, sample.columns.price, number(amountAt(target, r, sample.columns.price), "#,##0.00,"));
  },
  "a code kept as a number": (target) => {
    const { rows, sample } = target;
    for (const r of rows) {
      const code = String(cellAt(target, r, sample.columns.code)?.v);
      if (/^\d+$/.test(code))
        put(target, r, sample.columns.code, number(Number(code), "0".repeat(code.length)));
    }
  },
};

// The file with that mutation.
export const mutate = (
  bytes: Uint8Array,
  sample: Sample,
  { mutation, random }: { mutation: Mutation; random: Random },
): Uint8Array => {
  const book = xlsx.read(bytes, { cellNF: true, cellStyles: true });
  const sheet = book.Sheets[sample.tab] as xlsx.WorkSheet;
  const { e } = xlsx.utils.decode_range(sheet["!ref"] as string);
  const isProduct = (r: number): boolean =>
    [sample.columns.code, sample.columns.price].every((c) => sheet[at(r, c)] !== undefined);
  const rows = Array.from({ length: e.r + 1 }, (_, r) => r).filter((r) => r > sample.head && isProduct(r));
  mutation({ sheet, sample, random, rows, width: e.c + 1 });
  return xlsx.write(book, { type: "buffer", bookType: "xlsx" }) as Uint8Array;
};

// The same numbers for the same seed (mulberry32).
export const seeded = (seed: number): Random => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
};

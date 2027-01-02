// Tests only: what may go wrong in a supplier's file, done on purpose to a sample: each mutation changes what the file says, never what
// the supplier charges, so the list has to wait or to be read with the prices it had.
import * as xlsx from "xlsx";
import type { Sample } from "./fileFixtures";
import { reviewMutations } from "./reviewMutations";
import { valueMutations } from "./valueMutations";
import {
  amountAt,
  at,
  append,
  cellAt,
  lengthOf,
  number,
  one,
  put,
  rowOf,
  stretch,
  text,
  type Mutation,
  type Random,
} from "./sheetChanges";

const currencies = ["[$U$S] #,##0.00", '"US$" #,##0.00', "[$€-407] #,##0.00", '"USD" 0.00'];

export const mutations: Record<string, Mutation> = {
  "another currency in the cell's format": (target) => {
    const { rows, random, sample } = target;
    const z = one(random, currencies);
    for (const r of random() < 0.5 ? rows : [one(random, rows)])
      put(target, [r, sample.columns.price], number(amountAt(target, r, sample.columns.price), z));
  },
  "another currency in the title": (target) => {
    const { head, columns } = target.sample;
    put(target, [head, columns.price], text(`${String(cellAt(target, head, columns.price)?.v)} U$S`));
  },
  "another currency in a note": (target) =>
    append(target, [[text("Los precios están expresados en dólares estadounidenses")]]),
  "the cells of a row one place to the left": (target) => {
    const { rows, random, sample, width } = target;
    const r = one(random, rows);
    const cells = rowOf(target, r);
    const from = 1 + Math.floor(random() * sample.columns.price);
    for (let c = from; c < width; c += 1) put(target, [r, c], cells[c + 1]);
  },
  "the cells of a row one place to the right": (target) => {
    const { rows, random, sample, width } = target;
    const r = one(random, rows);
    const cells = rowOf(target, r);
    const from = 1 + Math.floor(random() * sample.columns.price);
    for (let c = from; c < width; c += 1) put(target, [r, c], c === from ? undefined : cells[c - 1]);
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
      if (c !== sample.columns.price) put(target, [before, c], cellAt(target, r, c));
  },
  "two columns changed places under their titles": (target) => {
    const { price, other } = target.sample.columns;
    for (const r of target.rows) {
      const [first, second] = [cellAt(target, r, price), cellAt(target, r, other)];
      put(target, [r, price], second);
      put(target, [r, other], first);
    }
  },
  "a stretch of prices some rows away": (target) => {
    const { price } = target.sample.columns;
    const rows = stretch(target, lengthOf(target) + 4);
    const by = 1 + Math.floor(target.random() * 2);
    const cells = rows.map((r) => cellAt(target, r, price));
    rows.forEach((r, index) => put(target, [r, price], cells[(index + by) % rows.length]));
  },
  "a stretch of prices multiplied": (target) => {
    const { price } = target.sample.columns;
    const by = one(target.random, [10, 100, 1000, 0.1, 0.01]);
    for (const r of stretch(target, lengthOf(target)))
      put(target, [r, price], number(amountAt(target, r, price) * by));
  },
  ...valueMutations,
  ...reviewMutations,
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

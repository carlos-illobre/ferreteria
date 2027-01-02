// Tests only: what may go wrong in the values of a supplier's sheet (mutations.ts).
import type * as xlsx from "xlsx";
import {
  amountAt,
  append,
  cellAt,
  grow,
  lengthOf,
  number,
  one,
  put,
  rowOf,
  stretch,
  text,
  type Mutation,
} from "./sheetChanges";

export const valueMutations: Record<string, Mutation> = {
  "a price as an ambiguous text": (target) => {
    const { price } = target.sample.columns;
    for (const r of stretch(target, 1 + Math.floor(target.random() * 2)))
      put(target, [r, price], text(amountAt(target, r, price).toFixed(3)));
  },
  "every price as an ambiguous text": (target) => {
    const { price } = target.sample.columns;
    for (const r of target.rows) put(target, [r, price], text(amountAt(target, r, price).toFixed(3)));
  },
  "a price that is no number": (target) => {
    const { rows, random, sample } = target;
    const words = ["consultar", "-", "s/stock", "1.2.3", "#N/A", "12 a 15"];
    put(target, [one(random, rows), sample.columns.price], text(one(random, words)));
  },
  "a negative price": (target) => {
    const { rows, random, sample } = target;
    const r = one(random, rows);
    put(target, [r, sample.columns.price], number(-amountAt(target, r, sample.columns.price)));
  },
  "a price without its code": (target) =>
    put(target, [one(target.random, target.rows), target.sample.columns.code], undefined),
  "a group of rows missing": (target) => {
    for (const r of stretch(target, 6 + lengthOf(target)))
      for (let c = 0; c < target.width; c += 1) put(target, [r, c], undefined);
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
    if (random() < 0.5) put(target, [sample.head, width], text("Contado"));
    for (const r of rows) put(target, [r, width], number(amountAt(target, r, sample.columns.price) * 0.9));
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
    for (const r of target.rows) put(target, [r, price], number(amountAt(target, r, price) * 1.21));
  },
  "a price a format shows as another": (target) => {
    const { rows, random, sample } = target;
    const r = one(random, rows);
    put(target, [r, sample.columns.price], number(amountAt(target, r, sample.columns.price), "#,##0.00,"));
  },
  "a code kept as a number": (target) => {
    const { rows, sample } = target;
    for (const r of rows) {
      const code = String(cellAt(target, r, sample.columns.code)?.v);
      if (/^\d+$/.test(code))
        put(target, [r, sample.columns.code], number(Number(code), "0".repeat(code.length)));
    }
  },
};

// Tests only: what an independent review found that went by in silence (mutations.ts): what the format of a cell, a note over some rows, the names, the
// codes, the packs and the offers say of a price.
import * as xlsx from "xlsx";
import {
  amountAt,
  cellAt,
  insert,
  lengthOf,
  number,
  one,
  put,
  stretch,
  text,
  type Mutation,
  type Target,
} from "./sheetChanges";

const unknownMarks = ['"U$ "#,##0.00', '"DOL" #,##0.00', "[$UYU] #,##0.00", '#,##0.00" Dls."'];
const termsInFormat = [
  '#,##0.00" x 10 u"',
  '#,##0.00" + IVA"',
  '"desde "#,##0.00',
  '"-"#,##0.00',
  '#,##0.00" c/100"',
];
const termsInNotes = [
  ...["+10 % desde acá", "Precios por 100 unidades", "Recargo 15% sobre estos precios"],
  ...["Artículos siguientes: precio por docena", "Estos precios corresponden a la caja cerrada"],
  ...["LISTA DEROGADA - NO USAR", "Sujetos a confirmación", "Multiplicar por la cotización del día"],
];

// Some prices, or all of them, as the format says.
const withFormat = (target: Target, formats: string[]): void => {
  const { rows, random, sample } = target;
  const z = one(random, formats);
  for (const r of random() < 0.5 ? rows : [one(random, rows)])
    put(target, [r, sample.columns.price], number(amountAt(target, r, sample.columns.price), z));
};

const exchange = (target: Target, [first, second]: [number, number], c: number): void => {
  const [mine, theirs] = [cellAt(target, first, c), cellAt(target, second, c)];
  put(target, [first, c], theirs);
  put(target, [second, c], mine);
};
const two = ({ rows, random }: Target): [number, number] => {
  const at = Math.floor(random() * (rows.length - 1));
  return [rows[at] as number, rows[at + 1] as number];
};

export const reviewMutations: Record<string, Mutation> = {
  "a currency nobody knows in the cell's format": (target) => withFormat(target, unknownMarks),
  "for how many the price is, in the cell's format": (target) => withFormat(target, termsInFormat),
  "a note among the rows that changes their prices": (target) =>
    insert(target, one(target.random, target.rows), [text(one(target.random, termsInNotes))]),
  "the names of a stretch one row away": (target) => {
    const { name } = target.sample.columns;
    const rows = stretch(target, lengthOf(target) + 2);
    const cells = rows.map((r) => cellAt(target, r, name));
    rows.forEach((r, index) => put(target, [r, name], cells[(index + 1) % rows.length]));
  },
  "two codes exchanged": (target) => exchange(target, two(target), target.sample.columns.code),
  "a product without its name": (target) =>
    put(target, [one(target.random, target.rows), target.sample.columns.name], undefined),
  "a code written in another way": (target) => {
    const r = one(target.random, target.rows);
    const { code } = target.sample.columns;
    put(target, [r, code], text(`N-${String(cellAt(target, r, code)?.v)}`));
  },
  "another pack": (target) => {
    const { rows, random, sample } = target;
    const r = one(random, rows);
    const { pack } = sample.columns;
    const before = parseFloat(String(cellAt(target, r, pack)?.v)) || 1;
    put(target, [r, pack], number(Math.round(before * 10 * 100) / 100));
  },
  "prices that are nought": (target) => {
    for (const r of stretch(target, lengthOf(target)))
      put(target, [r, target.sample.columns.price], number(0));
  },
};

// Only of a list with offers in a tab of its own: what each one says of its product.
export const offerMutations: Record<string, (sheet: xlsx.WorkSheet, r: number) => void> = {
  "an offer ten times its price": (sheet, r) => changeOffer(sheet, r, (price) => price * 10),
  "an offer a tenth of its price": (sheet, r) => changeOffer(sheet, r, (price) => price / 10),
  "an offer dearer than the list": (sheet, r) => changeOffer(sheet, r, (price) => price * 1.6),
  "the offer of another product": (sheet, r) => {
    const [mine, next] = [r, r + 1].map((row) => xlsx.utils.encode_cell({ r: row, c: 1 })) as [
      string,
      string,
    ];
    [sheet[mine], sheet[next]] = [sheet[next] as xlsx.CellObject, sheet[mine] as xlsx.CellObject];
  },
};

const money = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const changeOffer = (sheet: xlsx.WorkSheet, r: number, by: (price: number) => number): void => {
  const place = xlsx.utils.encode_cell({ r, c: 4 });
  const written = String((sheet[place] as xlsx.CellObject).v);
  const price = Number(/\$ ([\d.]+,\d+)/.exec(written)?.[1]?.replaceAll(".", "").replace(",", "."));
  sheet[place] = text(written.replace(/\$ [\d.]+,\d+/, `$ ${money.format(by(price))}`));
};

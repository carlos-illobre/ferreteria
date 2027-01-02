// RF-LP-21 ADR-0067 §8: the value of the cell a person pointed at, in each of the rows it is about: as it is seen, never written.
import type { Settling } from "./settling";
import type { AmountPlace, CellPlace, ProductDatum } from "../parsedList";
import { columnKey } from "../recipe/tableColumns";
import { placeIn } from "../recipe/reading";
import { shownNumbers } from "../seen/shownNumbers";
import type { Choice, Product } from "./causeTypes";
import { placedAs } from "./datumPlace";

type Cell = Extract<Choice, { kind: "cell" }>;

// The title over a cell, in the last table that starts before it; null: it has none.
export const titleOver = (
  { reading }: Pick<Settling, "reading">,
  { tab, row, column }: CellPlace,
): string | null => {
  const over = reading.tables.filter(
    ({ sheet, at }) => sheet.name === tab && placeIn(sheet, at, 0).row < row,
  );
  const table = over.reduce<(typeof over)[number] | null>(
    (last, one) => (last && last.at >= one.at ? last : one),
    null,
  );
  return table?.titles.get(column - (table.sheet.start?.column ?? 0)) ?? null;
};

// Where the supplier moved it, it is found by its title.
const columnIn = (
  settling: Settling,
  { title, column }: Cell,
  { tab, row }: Pick<CellPlace, "tab" | "row">,
): number | null => {
  if (title === null) return column;
  const cells = settling.seen.rowAt(tab, row) ?? [];
  const found = cells.find((cell) => {
    const over = titleOver(settling, { tab, row, column: cell.column });
    return over !== null && columnKey(over) === columnKey(title);
  });
  return found?.column ?? null;
};

// The only number a cell shows; null: none, or more than one.
export const amountAt = ({ seen }: Pick<Settling, "seen">, place: CellPlace): number | null => {
  const numbers = shownNumbers(seen.textAt(place) ?? "", seen.marksOf(place));
  const [only, another] = numbers;
  return only && !another ? only.value : null;
};

type Write = (product: Product, value: number, place: CellPlace) => Product | null;
const vatRates = [0, 10.5, 21, 27];
const writes: Partial<Record<ProductDatum, Write>> = {
  price: (product, value, cell) => withAmount(product, "price", { value, cell }),
  offer: (product, value, cell) => withAmount({ ...product, offerPriceE4: value }, "offer", { value, cell }),
  pack: (product, value, { column }) =>
    Number.isInteger(value) && value > 0
      ? placedAs({ ...product, unitsPerPack: value }, "pack", { columns: { pack: [column] } })
      : null,
  vat: (product, value, { column }) => {
    const rate = value < 1 ? Number((value * 100).toFixed(4)) : value;
    if (!vatRates.includes(rate)) return null;
    return placedAs({ ...product, vatRateE2: Math.round(rate * 100) }, "vat", { columns: { vat: [column] } });
  },
};

// The cell it was read from already: of a pack, or in dollars, it is the same sum.
const scaleAt = (read: AmountPlace | null, { row, column }: CellPlace): number =>
  read?.cells.some((cell) => cell.column === column && cell.row === row) ? read.scale : 1;

function withAmount(
  product: Product,
  datum: "price" | "offer",
  { value, cell }: { value: number; cell: CellPlace },
): Product | null {
  if (!(value > 0) || !product.place) return null;
  const scale = scaleAt(product.place[datum], cell);
  const e4 = Math.round(value * scale * 10_000);
  const amount = { [datum === "price" ? "listPriceE4" : "offerPriceE4"]: e4 };
  const from = { [datum]: { cells: [cell], scale }, columns: { [datum]: [cell.column] } };
  return placedAs({ ...product, ...amount }, datum, from);
}

const cellOf = (settling: Settling, { sheet: tab, place }: Product, choice: Cell): CellPlace | null => {
  if (!place) return null;
  const { row } = place;
  const column = columnIn(settling, choice, { tab, row });
  return column === null ? null : { tab, row, column };
};

// The product with that cell as its datum; null: in its row it is no such value.
export const withCell = (
  settling: Settling,
  product: Product,
  { datum, choice }: { datum: ProductDatum; choice: Cell },
): Product | null => {
  const cell = cellOf(settling, product, choice);
  if (!cell) return null;
  const value = amountAt(settling, cell);
  return value === null ? null : (writes[datum]?.(product, value, cell) ?? null);
};

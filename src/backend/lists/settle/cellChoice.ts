// RF-LP-21 ADR-0067 §8: the value of the cell a person pointed at, in each of the rows it is about: as it is seen, never written.
import type { Settling } from "./settling";
import type { CellPlace, ProductDatum } from "../parsedList";
import { columnKey } from "../recipe/tableColumns";
import { placeIn } from "../recipe/reading";
import { shownNumbers } from "../seen/shownNumbers";
import type { Choice, Product } from "./causeTypes";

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
const columnIn = (settling: Settling, { title, column }: Cell, tab: string, row: number): number | null => {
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
  return numbers.length === 1 ? (numbers[0]?.value ?? null) : null;
};

type Write = (product: Product, value: number, place: CellPlace) => Product | null;
const vatRates = [0, 10.5, 21, 27];
const writes: Partial<Record<ProductDatum, Write>> = {
  price: (product, value, cell) => withAmount(product, "price", { value, cell }),
  offer: (product, value, cell) => withAmount({ ...product, offerPriceE4: value }, "offer", { value, cell }),
  pack: (product, value) =>
    Number.isInteger(value) && value > 0 ? { ...product, unitsPerPack: value } : null,
  vat: (product, value) => {
    const rate = value < 1 ? Number((value * 100).toFixed(4)) : value;
    return vatRates.includes(rate) ? { ...product, vatRateE2: Math.round(rate * 100) } : null;
  },
};

function withAmount(
  product: Product,
  datum: "price" | "offer",
  { value, cell }: { value: number; cell: CellPlace },
): Product | null {
  if (!(value > 0) || !product.place) return null;
  // The cell it was read from already: of a pack, or in dollars, it is the same sum.
  const read = product.place[datum];
  const isSame = read?.cells.some(({ column, row }) => column === cell.column && row === cell.row) ?? false;
  const scale = isSame ? (read?.scale ?? 1) : 1;
  const e4 = Math.round(value * scale * 10_000);
  const place = { ...product.place, [datum]: { cells: [cell], scale } };
  return { ...product, place, ...(datum === "price" ? { listPriceE4: e4 } : { offerPriceE4: e4 }) };
}

// The product with that cell as its datum; null: in its row it is no such value.
export const withCell = (
  settling: Settling,
  product: Product,
  { datum, choice }: { datum: ProductDatum; choice: Cell },
): Product | null => {
  const { sheet: tab, place } = product;
  const column = place ? columnIn(settling, choice, tab, place.row) : null;
  if (!place || column === null) return null;
  const cell = { tab, row: place.row, column };
  const value = amountAt(settling, cell);
  return value === null ? null : (writes[datum]?.(product, value, cell) ?? null);
};

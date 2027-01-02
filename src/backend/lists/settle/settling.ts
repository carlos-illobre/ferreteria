// RF-LP-21 ADR-0067 §8: what goes along while a sheet's causes are looked for, one after the other: the products still sure, the ones
// that stay with their price of before, and the questions left. A product's datum is asked about once: by the first cause it has.
import type { SheetBook } from "@backend/app/readBook";
import { cellText } from "../cellText";
import type { ProductDatum } from "../parsedList";
import { columnKey } from "../recipe/tableColumns";
import type { RecipeReading } from "../recipe/runRecipe";
import type { SeenBook } from "../seen/seenBook";
import type { LooseText } from "./looseTexts";
import type { Cause, CauseCase, Product, Ruling } from "./causeTypes";
import type { InForce, InForceProduct } from "./inForce";

export interface Settling {
  book: SheetBook;
  reading: RecipeReading;
  seen: SeenBook;
  inForce: InForce | null;
  // What the other suppliers have in force, by their names.
  others: Record<string, InForce>;
  before: Map<string, InForceProduct>;
  rulings: Ruling[];
  loose: LooseText[];
  // The day the list says: in its name or, without one, in its texts.
  listDay: string | null;
  // By code, as the list has it.
  products: Map<string, Product>;
  kept: Set<string>;
  // The new ones a person left out.
  leftOut: Product[];
  // The rows with something that could not be read: none of them is taken by another answer.
  unsure: Set<Product>;
  // What a person already said of a product: no later cause asks it again.
  settled: Map<string, Set<ProductDatum | "product">>;
  // The ones with a question open.
  waiting: Set<string>;
  causes: Cause[];
}

const rowTexts = (book: SheetBook, tab: string, row: number): string[] =>
  book
    .filter(({ name }) => name === tab)
    .flatMap(({ rows, start = { row: 0 } }) => rows.slice(row - 1 - start.row, row - start.row).flat())
    .map(cellText)
    .filter(Boolean);

export const rowKeyOf = (book: SheetBook, tab: string, row: number): string =>
  columnKey([tab, ...rowTexts(book, tab, row)].join(" | "));

export const caseOf = ({ book, before }: Settling, product: Product): CauseCase => {
  const { code, name, sheet: tab, listPriceE4 } = product;
  const { row } = product.place ?? { row: null };
  return {
    ...{ tab, row, code, name },
    rowKey: row === null ? code : rowKeyOf(book, tab, row),
    beforeE4: before.get(code)?.priceE4 ?? null,
    nowE4: listPriceE4,
  };
};

export const rulingOf = ({ rulings }: Settling, key: string): Ruling | undefined =>
  rulings.findLast((ruling) => ruling.key === key);

export const settle = ({ settled }: Settling, code: string, datum: ProductDatum | "product"): void =>
  void settled.set(code, (settled.get(code) ?? new Set()).add(datum));

// It stays out of the list: with its price of before, if it has one.
export const leave = ({ products, kept, leftOut, before }: Settling, product: Product): void => {
  const { code } = product;
  products.delete(code);
  if (before.has(code)) kept.add(code);
  else leftOut.push(product);
};

// Grouped by what they have in common: one answer for all.
export const groupBy = <Item>(items: Item[], keyOf: (item: Item) => string): Map<string, Item[]> => {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
};

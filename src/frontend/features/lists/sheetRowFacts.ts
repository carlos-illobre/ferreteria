// RF-VP-21 RF-VP-25: what a row of a sheet says, column by column, and which of its products was touched.
import type { SheetProduct, SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { columnLetters } from "./sheetTexts";

export interface SheetFact {
  name: string;
  text: string;
  isNumber: boolean;
}

// The product of the block that was touched; its first one, from the keyboard or between two blocks.
export const productAt = ({ products = [] }: SheetRow, column: number): SheetProduct | undefined =>
  products.find(({ from, to }) => column >= from && column <= to) ?? products[0];

const letterOf = ({ columns }: SheetTab, at: number): string =>
  columnLetters((columns[at] as SheetTab["columns"][number]).at);

// By its header or, without one, by its letter.
const nameOf = (tab: SheetTab, at: number): string => {
  const own = tab.head === null ? undefined : tab.rows[tab.head]?.cells[at];
  return own || `Columna ${letterOf(tab, at)}`;
};

// Two columns may have the same header: the second one says its letter too.
const withoutRepeats = (facts: (SheetFact & { at: number })[], tab: SheetTab): SheetFact[] => {
  const seen = new Set<string>();
  return facts.map(({ at, name, ...fact }) => {
    const isRepeated = seen.has(name);
    seen.add(name);
    return { ...fact, name: isRepeated ? `${name} (${letterOf(tab, at)})` : name };
  });
};

// The filled cells of the row; of a row with several products, only the ones of that one.
export const sheetRowFacts = (
  tab: SheetTab,
  row: SheetRow,
  product: SheetProduct | undefined,
): SheetFact[] => {
  const { from, to } = product ?? { from: 0, to: row.cells.length };
  const facts = row.cells.flatMap((text, at) =>
    text && at >= from && at <= to
      ? [{ at, name: nameOf(tab, at), text, isNumber: row.numbers.includes(at) }]
      : [],
  );
  return withoutRepeats(facts, tab);
};

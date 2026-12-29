// RF-VP-16 RF-VP-18, ADR-0059 §5: which rows of a tab have every word typed, in any of its columns, without accents nor
// capitals; a number, with its thousands or without them. The text to search is made once per tab.
import { foldText } from "@modules/es-ar/shared/foldText";
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";

// What no cell has: control characters.
const betweenCells = "\u0001";
const betweenRows = "\u0002";

export const withoutThousands = (text: string): string => text.replaceAll(".", "");

const textOf = ({ cells, numbers }: SheetRow): string =>
  [...cells, ...numbers.map((at) => withoutThousands(cells[at] as string))].join(betweenCells);

const folded = new WeakMap<SheetTab, string[]>();

// Folding one long text is much faster than one per row.
const foldedOf = (tab: SheetTab): string[] => {
  const kept = folded.get(tab);
  if (kept) return kept;
  const made = foldText(tab.rows.map(textOf).join(betweenRows)).split(betweenRows);
  folded.set(tab, made);
  return made;
};

export const sheetWords = (query: string): string[] => foldText(query).split(/\s+/).filter(Boolean);

// lines: the rows under the header, by their place in the tab's rows.
export const sheetMatches = (tab: SheetTab, lines: number[], words: string[]): number[] => {
  if (!words.length) return [];
  const texts = foldedOf(tab);
  return lines.filter((at) => words.every((word) => texts[at]?.includes(word)));
};

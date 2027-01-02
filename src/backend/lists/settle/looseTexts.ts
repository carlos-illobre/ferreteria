// RF-LP-21 ADR-0067 §5: the texts of a sheet that are neither a title nor of a product: a letterhead, the name of a group, a note. Any of them may change what is
// paid and no list of words knows them all, so a new one is asked about once.
import { cellText } from "../cellText";
import { looksLikeTitles, looksPriced } from "../recipe/looksPriced";
import { foldCell } from "../recipe/foldText";
import { columnKey } from "../recipe/tableColumns";
import type { BookSheet } from "../recipe/reading";
import { changesPrices } from "./termCauses";
import type { Settling } from "./settling";

export interface LooseText {
  tab: string;
  row: number;
  text: string;
}

const mostLetters = 300;
type Row = BookSheet["rows"][number];

// What the rows of products, headers and unread ones say is asked about elsewhere.
const readRows = ({ reading }: Settling): Set<string> => {
  const { list, unread, tables } = reading;
  const products = [...list.products, ...unread.flatMap(({ product }) => product ?? [])];
  // One that could not be read and has neither a price nor a code is a note under the titles.
  const priced = unread.filter(({ cells }) => looksPriced(cells));
  return new Set([
    ...products.map(({ sheet, place }) => `${place?.row} ${sheet}`),
    ...priced.map(({ sheet, row }) => `${row} ${sheet}`),
    ...tables.flatMap(({ sheet, at, height }) =>
      Array.from({ length: height }, (_, down) => `${at + down + 1 + (sheet.start?.row ?? 0)} ${sheet.name}`),
    ),
  ]);
};

const textsIn = (cells: Row): string[] =>
  cells
    .filter((cell) => typeof cell === "string" && /\p{L}/u.test(cell))
    .map((cell) => cellText(cell).slice(0, mostLetters));

// A row with a product's code is about that product, in any tab: its offer, its last change.
const isAbout = (cells: Row, codes: Set<string>): boolean =>
  cells.some((cell) => cell !== null && codes.has(foldCell(cell)));

const looseIn = (cells: Row): string[] => {
  const texts = textsIn(cells);
  // With an amount beside it, it is a row nobody read.
  return looksPriced(cells) || looksLikeTitles(cells) ? texts.filter(changesPrices) : texts;
};

export const looseTexts = (settling: Settling): LooseText[] => {
  const { list, unread } = settling.reading;
  const products = [...list.products, ...unread.flatMap(({ product }) => product ?? [])];
  const [codes, read] = [new Set(products.map(({ code }) => foldCell(code))), readRows(settling)];
  const found = settling.book.flatMap(({ name: tab, rows, start }) =>
    rows.flatMap((cells, at) => {
      const row = at + 1 + (start?.row ?? 0);
      if (read.has(`${row} ${tab}`) || isAbout(cells, codes)) return [];
      return looseIn(cells).map((text) => ({ tab, row, text }));
    }),
  );
  // Each one once, where it is first.
  return [...new Map(found.toReversed().map((one) => [columnKey(one.text), one])).values()].toReversed();
};

// known: null: nobody kept the ones of the list in force; then, only what looks like a term of the sale.
export const newTexts = (texts: LooseText[], known: string[] | null, said: Set<string>): LooseText[] => {
  const before = known && new Set(known.map(columnKey));
  const isNew = ({ text }: LooseText): boolean =>
    !said.has(columnKey(text)) && (before ? !before.has(columnKey(text)) : changesPrices(text));
  const open = texts.filter(isNew);
  // The ones that say so go first: with many, only some are shown.
  return [
    ...open.filter(({ text }) => changesPrices(text)),
    ...open.filter(({ text }) => !changesPrices(text)),
  ];
};

const days = /(?<!\d)\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}(?!\d)/g;
export const daysIn = (texts: LooseText[]): string[] => texts.flatMap(({ text }) => text.match(days) ?? []);

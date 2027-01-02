// ADR-0067 §9, RNF-22: what the AI that writes the recipes gets of a supplier's sheet: enough rows of each tab, with their real products and
// prices, to know where each thing is. Never the contact data: it is changed for invented
// one (aiCells), and so is any text over or under the table that is no note of the list.
import type { SheetBook, SheetCell } from "@backend/app/readBook";
import { sampleInventor, type SampleInventor } from "@backend/app/sampleInventor";
import { cellText } from "../cellText";
import { isFilled } from "../recipe/cleanCell";
import { isAmount, looksLikeTitles } from "../recipe/looksPriced";
import { columnUses } from "./aiColumns";
import { cleanRow, isProductRow } from "./aiCells";
import { plainFileName, tabNames } from "./tabNames";

type Row = SheetCell[];
type Tab = SheetBook[number];

// Over all the tabs: some 60,000 tokens.
const mostLetters = 150_000;
const firstRows = 30;
const lastRows = 10;
const spreadRows = 30;
// Rows of each shape (which cells have what).
const perShape = 3;

const kindOf = (cell: SheetCell): string => {
  if (!isFilled(cell)) return "_";
  return isAmount(cell) ? "9" : "a";
};
const shapeOf = (row: Row): string => row.map(kindOf).join("");

const chosenRows = ({ rows }: Tab): number[] => {
  const seen = new Map<string, number>();
  const step = Math.max(1, Math.floor(rows.length / spreadRows));
  const isSpread = (at: number): boolean => at < firstRows || at >= rows.length - lastRows || at % step === 0;
  const isNewShape = (row: Row): boolean => {
    const shape = shapeOf(row);
    const times = (seen.get(shape) ?? 0) + 1;
    seen.set(shape, times);
    return times <= perShape;
  };
  return [...rows.entries()]
    .filter(([at, row]) => row.some(isFilled) && (isNewShape(row) || isSpread(at)))
    .map(([at]) => at);
};

const headOf = ({ rows }: Tab): number => {
  const titles = rows.findIndex(looksLikeTitles);
  return titles < 0 ? rows.findIndex((row) => row.filter(isAmount).length > 1) : titles;
};

const written = (cell: SheetCell): string | number | null =>
  typeof cell === "number" ? cell : cellText(cell).slice(0, 200) || null;

// The last row with something like a product: under it there are notes and contacts.
const lastOf = ({ rows }: Tab): number => rows.findLastIndex(isProductRow);

// Its titles, or a group of its products: neither is a cell of a column.
const isTable = (cells: Row): boolean => !looksLikeTitles(cells) && cells.filter(isFilled).length > 1;

const tabText = (tab: Tab, alias: string, inventor: SampleInventor): string => {
  const [head, last, from] = [headOf(tab), lastOf(tab), tab.start?.row ?? 0];
  const uses = columnUses(tab.rows, tab.rows.filter(isProductRow));
  const lines = chosenRows(tab).map((at) => {
    const cells = tab.rows[at] as Row;
    const place = at < head || (last >= 0 && at > last) ? "loose" : "product";
    const row = cleanRow(cells, { place, uses: isTable(cells) ? uses : [] }, inventor);
    return `${at + 1 + from} ${JSON.stringify(row.map(written))}`;
  });
  return [`## Hoja «${alias}» (${tab.rows.length} filas)`, ...lines].join("\n");
};

const titlesOf = ({ rows }: Tab): string[] =>
  (rows.find(looksLikeTitles) ?? []).filter(isFilled).map(cellText);

export interface WriterSample {
  text: string;
  // The names of all its tabs: they stay here (tabNames).
  tabs: string[];
  // The titles of its tables: their words are nobody's name.
  titles: string[];
}

export const writerSample = (book: SheetBook, fileName: string): WriterSample => {
  const inventor = sampleInventor(Math.random);
  const names = book.map(({ name }) => name);
  const { aliasOf } = tabNames(names);
  const tabs = book.filter(({ rows }) => rows.some((row) => row.some(isFilled)));
  const share = Math.floor(mostLetters / Math.max(1, tabs.length));
  const texts = tabs.map((tab) => tabText(tab, aliasOf(tab.name), inventor).slice(0, share));
  return {
    text: [`Archivo: «${plainFileName(fileName)}»`, ...texts].join("\n\n"),
    tabs: names,
    titles: tabs.flatMap(titlesOf),
  };
};

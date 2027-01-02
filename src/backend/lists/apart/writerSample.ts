// ADR-0067 §9, RNF-22: what the AI that writes the recipes gets of a supplier's sheet: enough rows of each tab, with their real products and
// prices, to know where each thing is. Never the contact data: emails, phones, webs, CUIT, addresses and who attends are changed for
// invented ones, and so is any text over the table that is no note of the list.
import type { SheetBook, SheetCell } from "@backend/app/readBook";
import { sampleInventor, type SampleInventor } from "@backend/app/sampleInventor";
import { sampleText } from "@backend/app/sampleText";
import { cellText } from "../cellText";
import { isFilled } from "../recipe/cleanCell";
import { isAmount, looksLikeTitles } from "../recipe/looksPriced";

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

// A contact's row is rewritten whole, unless it has a product in it.
const withoutContacts = (row: Row, isOverTable: boolean, inventor: SampleInventor): Row => {
  const texts = row.filter((cell) => typeof cell === "string");
  const isContact = texts.some(sampleText.isContact) && row.filter(isAmount).length < 2;
  return row.map((cell) => {
    if (typeof cell !== "string") return cell;
    if (isContact) return sampleText.invented(cell, "contact", inventor);
    const isNote = sampleText.isListNote(cell);
    return isOverTable && !isNote
      ? sampleText.invented(cell, "note", inventor)
      : sampleText.kept(cell, inventor);
  });
};

const written = (cell: SheetCell): string | number | null =>
  typeof cell === "number" ? cell : cellText(cell).slice(0, 200) || null;

const tabText = (tab: Tab, inventor: SampleInventor): string => {
  const [head, from] = [headOf(tab), tab.start?.row ?? 0];
  const lines = chosenRows(tab).map((at) => {
    const row = withoutContacts(tab.rows[at] as Row, at < head, inventor);
    return `${at + 1 + from} ${JSON.stringify(row.map(written))}`;
  });
  return [`## Hoja «${tab.name}» (${tab.rows.length} filas)`, ...lines].join("\n");
};

export const writerSample = (book: SheetBook, fileName: string): string => {
  const inventor = sampleInventor(Math.random);
  const tabs = book.filter(({ rows }) => rows.some((row) => row.some(isFilled)));
  const share = Math.floor(mostLetters / Math.max(1, tabs.length));
  const texts = tabs.map((tab) => tabText(tab, inventor).slice(0, share));
  return [`Archivo: «${sampleText.kept(fileName, inventor)}»`, ...texts].join("\n\n");
};

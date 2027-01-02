// RF-LP-22 ADR-0067 §5: the same file as SheetJS has it and as the second program does, cell by cell: what each one holds, the format of its numbers,
// the merged cells, what the supplier hid and the order of the tabs. Neither knows what the other said.
import type { SheetViewTab } from "@backend/app/sheetView";
import { foldText } from "../recipe/foldText";
import { formatFacts } from "./formatFacts";
import type { Merge, OtherBook, OtherTab, RawCell, RawTab } from "./rawTypes";

export interface ReaderDifference {
  tab: string;
  // From 1; null: of the whole tab.
  row: number | null;
  // From 0; null: of the whole row.
  column: number | null;
  // What each one says, in words; null: nothing.
  one: string | null;
  other: string | null;
}

export interface BothBooks {
  raw: RawTab[];
  // Only what is seen: what is not in it, SheetJS says it is hidden.
  seen: SheetViewTab[];
  other: OtherBook;
}

// A cell as it is compared: its kind, its value and, of a number, what its format does.
interface Told {
  value: string | number | boolean;
  format: string;
}

// «_x000D_» is how Excel writes a line break in the file: only one of the two gives it back.
const spaces = (text: string): string =>
  text
    .replace(/_x([0-9a-f]{4})_/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .normalize("NFC")
    .replace(/[\s\u200B\uFEFF]+/g, " ")
    .trim();

const toldOf = <Format>(
  [, value, format]: RawCell<Format>,
  formatOf: (format: Format) => string,
): Told | null => {
  if (typeof value === "number") return { value, format: formatOf(format as Format) };
  if (typeof value === "boolean") return { value, format: "" };
  const text = spaces(value);
  return text === "" ? null : { value: text, format: "" };
};

// A date goes through the calendar in the second program: a thousandth of a second is the same moment.
const slackOf = (value: number, format: string): number =>
  format === "date" ? 2e-8 : 1e-12 * Math.abs(value);

const isSameValue = ({ value: one, format }: Told, { value: other }: Told): boolean =>
  typeof one === "number" && typeof other === "number"
    ? Math.abs(one - other) <= slackOf(one, format)
    : one === other;

const isSame = (one: Told | null, other: Told | null): boolean =>
  one && other ? one.format === other.format && isSameValue(one, other) : one === other;

const say = (told: Told | null): string | null =>
  told && `${told.value}${told.format === "" ? "" : ` (${told.format})`}`;

type Cells = Map<number, Map<number, Told>>;

const cellsOf = <Format>({ rows }: RawTab<Format>, formatOf: (format: Format) => string): Cells =>
  new Map(
    rows.flatMap(([row, cells]) => {
      const told = cells.flatMap((cell) => {
        const one = toldOf(cell, formatOf);
        return one ? [[cell[0], one] as const] : [];
      });
      return told.length ? [[row, new Map(told)] as const] : [];
    }),
  );

const keysOf = (...maps: ReadonlyMap<number, unknown>[]): number[] => [
  ...new Set(maps.flatMap((map) => [...map.keys()])),
];

const nothing: ReadonlyMap<number, Told> = new Map();

const cellDifferences = (tab: string, [one, other]: [Cells, Cells]): ReaderDifference[] =>
  keysOf(one, other).flatMap((row) => {
    const [mine = nothing, theirs = nothing] = [one.get(row), other.get(row)];
    return keysOf(mine, theirs).flatMap((column) => {
      const [first, second] = [mine.get(column) ?? null, theirs.get(column) ?? null];
      return isSame(first, second) ? [] : [{ tab, row, column, one: say(first), other: say(second) }];
    });
  });

const wordOf = (isHidden: boolean): string => (isHidden ? "escondida" : "a la vista");

// Where the two do not say the same of what is hidden: the places each one hides.
const hiddenOnes = (
  places: number[],
  [one, other]: [(at: number) => boolean, (at: number) => boolean],
): { at: number; one: string; other: string }[] =>
  places
    .filter((at) => one(at) !== other(at))
    .map((at) => ({ at, one: wordOf(one(at)), other: wordOf(other(at)) }));

// Of the rows and the columns with something in them: an empty one hides nothing.
const hiddenDifferences = (view: SheetViewTab, tab: OtherTab, cells: Cells): ReaderDifference[] => {
  const shownRows = new Set(view.rows.map(({ n }) => n));
  const shownColumns = new Set(view.columns.map(({ at }) => at));
  const hiddenRows = new Set(tab.hiddenRows);
  const isHiddenColumn = (at: number): boolean =>
    tab.hiddenColumns.some(([from, to]) => at >= from && at <= to);
  const rows = hiddenOnes([...cells.keys()], [(at) => !shownRows.has(at), (at) => hiddenRows.has(at)]);
  const columns = hiddenOnes(keysOf(...cells.values()), [(at) => !shownColumns.has(at), isHiddenColumn]);
  return [
    ...rows.map(({ at: row, ...said }) => ({ tab: tab.name, row, column: null, ...said })),
    ...columns.map(({ at: column, ...said }) => ({ tab: tab.name, row: null, column, ...said })),
  ];
};

const mergeKeys = (merges: Merge[]): Map<string, Merge> =>
  new Map(
    merges
      .filter(([fromRow, fromColumn, toRow, toColumn]) => fromRow !== toRow || fromColumn !== toColumn)
      .map((merge) => [merge.join(" "), merge]),
  );

const mergeDifferences = (one: RawTab, other: OtherTab): ReaderDifference[] => {
  const [mine, theirs] = [mergeKeys(one.merges), mergeKeys(other.merges)];
  return [...new Map([...mine, ...theirs])]
    .filter(([key]) => mine.has(key) !== theirs.has(key))
    .map(([key, [row, column]]) => ({
      ...{ tab: one.name, row, column },
      ...{ one: mine.has(key) ? "unida con otras" : null, other: theirs.has(key) ? "unida con otras" : null },
    }));
};

const tabDifferences = ({ seen }: BothBooks, [one, other, formatAt]: [RawTab, OtherTab, string[]]) => {
  const view = seen.find(({ name }) => name === one.name);
  const cells: [Cells, Cells] = [
    cellsOf(one, formatFacts),
    cellsOf(other, (place) => formatAt[place] as string),
  ];
  const isHidden = view === undefined;
  if (isHidden !== other.hidden)
    return [{ tab: one.name, row: null, column: null, one: wordOf(isHidden), other: wordOf(other.hidden) }];
  return [
    ...cellDifferences(one.name, cells),
    ...mergeDifferences(one, other),
    ...(view ? hiddenDifferences(view, other, cells[1]) : []),
  ];
};

// A tab without cells is no list: one of the two may not count it (a chart's).
const written = <Tab extends RawTab<unknown>>(tabs: Tab[]): Tab[] =>
  tabs.filter(({ rows }) => rows.length > 0);

// A text has one tab, without a name of its own.
const isSameName = (one: string, other: string): boolean => other === "" || foldText(one) === foldText(other);

const nameOf = (tab: RawTab<unknown> | undefined): string | null => tab?.name ?? null;

export const compareReaders = (books: BothBooks): ReaderDifference[] => {
  const [mine, theirs] = [written(books.raw), written(books.other.tabs)];
  const formats = books.other.formats.map(formatFacts);
  const places = [...(mine.length > theirs.length ? mine : theirs).keys()];
  return places.flatMap((at) => {
    const [one, other] = [mine[at], theirs[at]];
    if (one && other && isSameName(one.name, other.name)) return tabDifferences(books, [one, other, formats]);
    const names = { one: nameOf(one), other: nameOf(other) };
    return [{ tab: String(names.one ?? names.other), row: null, column: null, ...names }];
  });
};

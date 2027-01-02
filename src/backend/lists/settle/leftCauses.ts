// RF-LP-21 ADR-0067 §8: the doubts over a whole sheet: what nobody read of it, and another currency. What a person said is not needed
// is not asked again while the sheet says the same.
import { cellText } from "../cellText";
import { columnKey } from "../recipe/tableColumns";
import { looksPriced } from "../recipe/looksPriced";
import { foldCell } from "../recipe/foldText";
import type { LeftRow } from "../recipe/rowsLeft";
import type { Cause, CauseCase, CauseKind, Product, Ruling } from "./causeTypes";
import { newTexts } from "./looseTexts";
import { groupBy, rowKeyOf, type Settling } from "./settling";

const has = (ruling: Ruling, kind: CauseKind): boolean =>
  ruling.kind === kind && ruling.choice.kind === "notNeeded";

const knownTitles = ({ rulings }: Settling, kind: CauseKind): Set<string> =>
  new Set(rulings.filter((one) => has(one, kind)).flatMap(({ titles }) => titles.map(columnKey)));
const knownRows = ({ rulings }: Settling, kind: CauseKind): Set<string> =>
  new Set(rulings.filter((one) => has(one, kind)).flatMap(({ rowKeys }) => rowKeys));

type Whole = Pick<Cause, "kind" | "reason"> & { cases: CauseCase[]; titles?: string[]; key?: string };
export const askWhole = ({ causes }: Settling, { key, titles = [], ...cause }: Whole): void => {
  if (cause.cases.length || titles.length)
    causes.push({ ...cause, key: key ?? cause.kind, datum: null, titles });
};

const rowCase = (
  { book }: Settling,
  { sheet: tab, row }: { sheet: string; row: number },
  name: string,
): CauseCase => ({
  ...{ tab, row, rowKey: rowKeyOf(book, tab, row), code: null, name },
  ...{ beforeE4: null, nowE4: null },
});

// A sheet with what looks like prices and no table of the recipe.
const sheetCauses = (settling: Settling, left: LeftRow[]): void => {
  const known = knownTitles(settling, "sheet");
  const sheets = groupBy(
    left.filter(({ why }) => why === "sheet"),
    ({ sheet }) => sheet,
  );
  for (const [name, rows] of sheets)
    if (!known.has(columnKey(name)))
      askWhole(settling, {
        ...{ kind: "sheet", key: `sheet ${name}`, titles: [name] },
        reason: `La hoja «${name}» tiene filas con precios que no se leen.`,
        cases: rows.map((row) => rowCase(settling, row, row.cells.join(" · "))),
      });
};

const columnCauses = (settling: Settling): void => {
  const known = knownTitles(settling, "columns");
  const left = settling.reading.leftColumns.map(({ sheet, column, title, row }) => ({
    ...{ sheet, row, title: title ?? `Columna ${column + 1} de «${sheet}», sin título` },
  }));
  const open = left.filter(({ title }) => !known.has(columnKey(title)));
  askWhole(settling, {
    ...{ kind: "columns", titles: [...new Set(open.map(({ title }) => title))] },
    reason: "Tiene columnas que no se leen.",
    cases: open.map((column) => rowCase(settling, column, column.title)),
  });
};

const reasons = {
  titles: "Hay otro encabezado en medio de la lista: lo que sigue puede tener otras columnas.",
  rows: "Hay filas con algo parecido a un código o a un precio que no se leyeron.",
  currency: "La planilla habla de otra moneda.",
  note: "No estaban en la lista anterior, o es la primera, y podrían cambiar los precios.",
};

const rowCauses = (settling: Settling, kind: keyof typeof reasons, rows: CauseCase[]): void => {
  const known = knownRows(settling, kind);
  askWhole(settling, { kind, reason: reasons[kind], cases: rows.filter(({ rowKey }) => !known.has(rowKey)) });
};

const unreadCauses = (settling: Settling): void => {
  const { left, unread } = settling.reading;
  sheetCauses(settling, left);
  const caseOf = (row: LeftRow | (typeof unread)[number]): CauseCase =>
    rowCase(settling, row, row.cells.join(" · "));
  rowCauses(settling, "titles", left.filter(({ why }) => why === "titles").map(caseOf));
  const outside = left.filter(({ why }) => why === "outside" || why === "skipped");
  const nameless = unread.filter(({ product, cells }) => product === null && looksPriced(cells));
  const rows = [...outside, ...nameless].map(caseOf);
  rowCauses(settling, "rows", [...new Map(rows.map((row) => [row.rowKey, row])).values()]);
};

const foreign = /u\$[sd]|us\$|\busd\b|\bdolar(?:es)?\b|\beuros?\b|€/;
const currencyMark = /^(?:u\$[sd]|us\$|usd|dolar(?:es)?|euros?|€)$/;

const everyProduct = ({ reading: { list, unread } }: Settling): Product[] => [
  ...list.products,
  ...unread.flatMap(({ product }) => product ?? []),
];

// One question for all of them, with their texts: those same ones are not asked again.
const noteCauses = (settling: Settling): void => {
  const unneeded = knownTitles(settling, "sheet");
  const texts = settling.loose.filter(({ tab }) => !unneeded.has(columnKey(tab)));
  const { inForce } = settling;
  const open = newTexts(texts, inForce ? inForce.looseTexts : [], knownTitles(settling, "note"));
  askWhole(settling, {
    ...{ kind: "note", reason: reasons.note, titles: open.map(({ text }) => text) },
    cases: open.map(({ tab, row, text }) => rowCase(settling, { sheet: tab, row }, text)),
  });
};

// Over the products, in a title or as a product's own mark; a product may be called «Dólar». A rate the recipe reads is known.
const currencyCauses = (settling: Settling): void => {
  const products = new Set(everyProduct(settling).map(({ sheet, place }) => `${place?.row} ${sheet}`));
  const rows = settling.book.flatMap(({ name, rows: all, start }) =>
    all.flatMap((cells, at) => {
      const row = at + 1 + (start?.row ?? 0);
      const test = products.has(`${row} ${name}`) ? currencyMark : foreign;
      const found = cells.find((cell) => typeof cell === "string" && test.test(foldCell(cell)));
      return found === undefined ? [] : [rowCase(settling, { sheet: name, row }, cellText(found))];
    }),
  );
  rowCauses(settling, "currency", rows);
};

export const leftCauses = (settling: Settling): void => {
  const { lostRows } = settling.reading;
  if (lostRows)
    askWhole(settling, {
      ...{ kind: "lost", titles: [String(lostRows)], cases: [] },
      reason: "El archivo tiene filas que no se pudieron separar en columnas.",
    });
  currencyCauses(settling);
  noteCauses(settling);
  unreadCauses(settling);
  columnCauses(settling);
};

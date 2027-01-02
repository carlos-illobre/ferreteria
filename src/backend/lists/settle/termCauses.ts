// RF-LP-21 ADR-0067 §8: what the sheet writes beside a price or over some of them, and changes what is paid: another currency, of how many it is, a
// surcharge. Whatever is not known to change nothing is asked about.
import { cellText } from "../cellText";
import type { AmountPlace, ProductPlace } from "../parsedList";
import { foldCell } from "../recipe/foldText";
import { raise, unsettled } from "./raise";
import { groupBy, type Settling } from "./settling";

// «$ 1.234,50», «ARS 12», «(3,00)», «5 c/u»: pesos, of each one.
const plain = /^(?:\$|ar\$|\$ ?ar|ars|pesos?|c\/u|cada uno|[\s()-])*$/;
const numbers = /\d[\d.,]*/g;

// What goes with the number of a cell; "": nothing that changes it.
export const markIn = (text: string): string => {
  const rest = foldCell(text.replace(numbers, " ")).trim();
  return plain.test(rest) ? "" : rest;
};

// Its format writes it: the value has nothing. A text was read by what it says.
const markOf = ({ seen }: Settling, tab: string, { row, price }: ProductPlace): string => {
  const cells = (price as AmountPlace).cells.filter((cell) => cell.tab === tab && cell.row === row);
  const columns = new Set(cells.map(({ column }) => column));
  const shown = (seen.rowAt(tab, row) ?? []).filter(
    ({ column, isNumber }) => isNumber && columns.has(column),
  );
  return shown.map(({ text }) => markIn(text)).join("");
};

export const markCauses = (settling: Settling): void => {
  const marked = unsettled(settling, "price").flatMap((product) => {
    const mark = product.place ? markOf(settling, product.sheet, product.place) : "";
    return mark ? [{ product, mark }] : [];
  });
  for (const [mark, group] of groupBy(marked, (one) => one.mark))
    raise(settling, {
      ...{ key: `mark ${mark}`, kind: "mark", datum: "price", products: group.map(({ product }) => product) },
      reason: `La planilla escribe «${mark}» con el precio.`,
    });
};

// What a rate of VAT says is asked about with the VAT.
const vatRates = /\biva\b[^%\d]{0,12}\d+(?:[.,]\d+)?\s*%|\d+(?:[.,]\d+)?\s*%\s*(?:de\s+)?iva\b/g;
const unit = "(?:u|un|uni?ds?|unidad(?:es)?|pzas?|piezas?|mts?|metros?|kgs?|kilos?|litros?|lts?)";
const terms = [
  /\d\s*%/,
  /\b(?:recargo|descuento|dc?to|bonific|aumento|rebaja)/,
  new RegExp(`\\b(?:por|x|cada)\\s*\\d+\\s*${unit}\\b`),
  /\b(?:por|cada)\s+\d+\b/,
  /\b(?:por|x|el|cada)\s+(?:ciento|cien|millar|mil|docena|gruesa|bulto|caja|pack)\b/,
];

export const changesPrices = (text: string): boolean => {
  const said = foldCell(text).replace(vatRates, " ");
  return terms.some((term) => term.test(said));
};

interface NoteRow {
  sheet: string;
  row: number;
  text: string;
}

// Over, between or under the products.
export const noteRows = ({ book }: Settling, codes: Set<string>): NoteRow[] =>
  book.flatMap(({ name: sheet, rows, start }) =>
    rows.flatMap((cells, at) => {
      if (cells.some((cell) => cell !== null && codes.has(foldCell(cell)))) return [];
      const found = cells.find((cell) => typeof cell === "string" && changesPrices(cell));
      return found === undefined ? [] : [{ sheet, row: at + 1 + (start?.row ?? 0), text: cellText(found) }];
    }),
  );

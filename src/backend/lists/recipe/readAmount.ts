// ADR-0067 §1: an amount as a list writes it: a number cell, or a text («$ 1.234,50», «U$S 3.20»). A text that may be two numbers
// («1.234») is read as the recipe says the sheet writes its decimals, and not at all when it does not say it.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import { foldCell } from "./foldText";
import { RowError } from "./recipeError";
import type { Decimal } from "./recipeTypes";

export type Currency = "ARS" | "USD" | "EUR";

const own = /^-?(?:\d+|[1-9]\d{0,2}(?:\.\d{3})+)(?:,\d+)?$/;
const english = /^-?(?:\d+|[1-9]\d{0,2}(?:,\d{3})+)(?:\.\d+)?$/;

const doubtful = (text: string, values: { own: number; english: number }, decimal: Decimal): number => {
  const value = decimal === "," ? values.own : values.english;
  // «3,700» with «,» for decimals would be 3.7: nobody writes a price so. It is somebody else's thousands.
  if (decimal === "auto" || !Number.isInteger(value))
    throw new RowError(`«${text}» puede ser ${values.own} o ${values.english}`);
  return value;
};

export const numberIn = (text: string, decimal: Decimal): number => {
  const values = {
    own: own.test(text) ? Number(text.replaceAll(".", "").replace(",", ".")) : NaN,
    english: english.test(text) ? Number(text.replaceAll(",", "")) : NaN,
  };
  const known = [...new Set(Object.values(values))].filter((value) => !Number.isNaN(value));
  const [value] = known;
  if (value === undefined) throw new RowError(`«${text}» no es un número`);
  return known.length > 1 ? doubtful(text, values, decimal) : value;
};

const marks: [Currency, RegExp, RegExp][] = [
  ["USD", /^(?:u\$[sd]|us\$|usd|u\$|dolar(?:es)?)(?![a-z])\.?/, /(?:u\$[sd]|us\$|usd|dolar(?:es)?)$/],
  ["EUR", /^(?:€|eur(?:os?)?)(?![a-z])/, /(?:€|eur(?:os?)?)$/],
  ["ARS", /^(?:ar\$|ars|\$|pesos?(?: argentinos)?)(?![a-z])/, /(?:ars|\$|pesos)$/],
];

// A cell that only names a currency: «USD», «$», «Dólares»; null: none known.
export const currencyOf = (cell: SheetCell): Currency | null => {
  const text = foldCell(cell);
  return marks.find(([, before]) => text !== "" && text.replace(before, "").trim() === "")?.[0] ?? null;
};

const withoutMark = (text: string): { rest: string; currency: Currency | null } => {
  for (const [currency, before, after] of marks) {
    const rest = text.replace(before, "").replace(after, "");
    if (rest !== text) return { rest: rest.trim(), currency };
  }
  return { rest: text, currency: null };
};

// The mark of the decimals of an amount written as a text, when it can only be one; null: it does not say.
export const decimalsOf = (written: string): "," | "." | null => {
  const text = withoutMark(foldCell(written)).rest;
  if (own.test(text) === english.test(text)) return null;
  return own.test(text) ? "," : ".";
};

export const readAmount = (
  cell: SheetCell,
  decimal: Decimal,
): { value: number; currency: Currency | null } => {
  if (typeof cell === "number") return { value: cell, currency: null };
  const { rest, currency } = withoutMark(foldCell(cell));
  // «1500.-», «1500,--».
  const text = rest.replace(/[.,]?-+$/, "").trim();
  if (!/\d/.test(text)) throw new RowError(`«${cellText(cell)}» no es un número`);
  return { value: numberIn(text, decimal), currency };
};

// The same for a condition: what is no number compares with nothing.
export const amountOrNull = (cell: SheetCell, decimal: Decimal): number | null => {
  try {
    return readAmount(cell, decimal).value;
  } catch {
    return null;
  }
};

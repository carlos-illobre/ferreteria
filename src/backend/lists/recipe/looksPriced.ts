// RF-LP-21 ADR-0067 §8: whether cells nobody read look like a product: an amount or a code beside something else. It knows nothing
// of the recipe, so a mistake of it does not hide them. In doubt, they do.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import { isFilled } from "./cleanCell";
import { foldCell } from "./foldText";

const date = /^\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}$/;
const moneyIn = /(?:\$|u\$s|us\$|usd)\s*\d/i;
const amount = /^-?[\d.,]*\d[.,-]*$/;
const code = /^(?=.*\d)[\p{L}\d._/-]{3,}$/u;

// A number, or a text that is one or has one in money.
export const isAmount = (cell: SheetCell | undefined): boolean => {
  if (typeof cell === "number") return cell !== 0;
  const text = cellText(cell);
  return !date.test(text) && (amount.test(text) || moneyIn.test(text));
};

const isCode = (cell: SheetCell): boolean => {
  const text = cellText(cell);
  return code.test(text) && !date.test(text);
};

// A number alone in its row: a page's, a year; with cents or in the thousands of pesos it may be a price.
const isPriceAlone = (cell: SheetCell): boolean =>
  moneyIn.test(cellText(cell)) || (typeof cell === "number" && (!Number.isInteger(cell) || cell >= 10_000));

export const looksPriced = (given: SheetCell[]): boolean => {
  const cells = given.filter(isFilled);
  const [only, another] = cells;
  if (only === undefined) return false;
  return another === undefined ? isPriceAlone(only) : cells.some((cell) => isAmount(cell) || isCode(cell));
};

const usualTitle =
  /^(?:cod(?:igo|\.)?|articulo|producto|descripcion|detalle|precio|p\. ?unit|iva|unidad|bulto|marca|importe|lista|oferta)(?![a-z])/;
const longestTitle = 40;

// Two or more titles of the usual ones, and no amount: a table starts there.
export const looksLikeTitles = (given: SheetCell[]): boolean => {
  const cells = given.filter(isFilled);
  const titles = cells.filter((cell) => usualTitle.test(foldCell(cell)));
  return (
    titles.length >= 2 && cells.every((cell) => !isAmount(cell) && cellText(cell).length <= longestTitle)
  );
};

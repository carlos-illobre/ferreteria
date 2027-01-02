// RF-LP-11 RF-LP-12, ADR-0067 §1: a price of a row, of each unit and in pesos, in ten-thousandths; null: the cell is empty. One in
// another currency is read only with the rate the sheet gives. It says where the amount is.
import type { AmountPlace } from "../parsedList";
import { cellText } from "../cellText";
import { isFilled } from "./cleanCell";
import { provedDecimal } from "./provedDecimal";
import { amountOrNull, readAmount, type Currency } from "./readAmount";
import { RowError } from "./recipeError";
import type { RecipeRow } from "./reading";
import { readSource } from "./readSource";
import type { PriceSpec, Source } from "./recipeTypes";

export interface PriceTerms {
  // The one of the row's own column, if the list has it.
  currency: Currency | null;
  rates: Partial<Record<Currency, Source>>;
  unitsPerPack: number | null;
}

const isCount = (count: number | null): count is number => count !== null && count > 0;

const rateIn = (source: Source | undefined, row: RecipeRow): number | null =>
  source === undefined ? null : amountOrNull(readSource(source, row), row.decimal);

const rateOf = (terms: PriceTerms, written: Currency | null, row: RecipeRow): number => {
  const currency = terms.currency ?? written ?? "ARS";
  if (currency === "ARS") return 1;
  const rate = rateIn(terms.rates[currency], row);
  if (!isCount(rate)) throw new RowError(`está en ${currency} y la planilla no da la cotización`);
  return rate;
};

// For how many units the price is: «por ciento», «por mil». Empty: one.
const countOf = (per: Source | undefined, row: RecipeRow): number => {
  const cell = per === undefined ? null : readSource(per, row);
  if (!isFilled(cell)) return 1;
  const count = amountOrNull(cell, row.decimal);
  if (!isCount(count)) throw new RowError(`«${cellText(cell)}» no es una cantidad`);
  return count;
};

// The price of a pack nobody knows the size of is the price of nothing.
const packOf = ({ unitsPerPack }: PriceTerms): number => {
  if (unitsPerPack === null) throw new RowError("es por bulto y la fila no dice cuántas unidades trae");
  return unitsPerPack;
};

const perUnit = (spec: Exclude<PriceSpec, string>, row: RecipeRow, terms: PriceTerms): number =>
  countOf(spec.per, row) * (spec.perPack ? packOf(terms) : 1);

export interface ReadPrice {
  e4: number;
  place: AmountPlace;
}

export const priceOf = (given: PriceSpec, row: RecipeRow, terms: PriceTerms): ReadPrice | null => {
  const spec = typeof given === "string" ? { from: given } : given;
  row.seenCells.length = 0;
  const cell = readSource(spec.from, row);
  const cells = [...row.seenCells];
  if (!isFilled(cell)) return null;
  // «1.234»: what its column proves; a note or the recipe itself has none.
  const decimal = cells.length ? provedDecimal(row.reading, cells) : row.decimal;
  const { value, currency } = readAmount(cell, decimal);
  if (value < 0) throw new RowError("es negativo");
  const [rate, count] = [rateOf(terms, currency, row), perUnit(spec, row, terms)];
  return { e4: Math.round((value * 10_000 * rate) / count), place: { cells, scale: rate / count } };
};

// RF-LP-11 RF-LP-12, ADR-0067 §1: a price of a row, of each unit and in pesos, in ten-thousandths; null: the cell is empty. One in
// another currency is read only with the rate the sheet gives.
import { cellText } from "../cellText";
import { isFilled } from "./cleanCell";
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

const perUnit = (spec: Exclude<PriceSpec, string>, row: RecipeRow, terms: PriceTerms): number =>
  countOf(spec.per, row) * (spec.perPack ? (terms.unitsPerPack ?? 1) : 1);

export const priceOf = (given: PriceSpec, row: RecipeRow, terms: PriceTerms): number | null => {
  const spec = typeof given === "string" ? { from: given } : given;
  const cell = readSource(spec.from, row);
  if (!isFilled(cell)) return null;
  const { value, currency } = readAmount(cell, row.decimal);
  if (value < 0) throw new RowError("es negativo");
  return Math.round((value * 10_000 * rateOf(terms, currency, row)) / perUnit(spec, row, terms));
};

// RF-LP-05 RF-LP-11 RF-IN-09, ADR-0067 §1: the VAT rate, the barcodes, the units of a pack and the unit of sale of a row. What may
// change what a product costs and is not understood is a RowError, never a guess.
import type { SheetCell } from "@backend/app/readBook";
import type { SaleUnit } from "@shared/sell/types";
import { cellText } from "../cellText";
import { isFilled } from "./cleanCell";
import { foldCell } from "./foldText";
import { amountOrNull } from "./readAmount";
import type { RecipeRow } from "./reading";
import { readPercent } from "./readPercent";
import { readSource } from "./readSource";
import { RowError } from "./recipeError";
import type { Decimal, PercentSpec, RecipeFields, Source } from "./recipeTypes";
import { saleUnitIn } from "./saleUnitIn";

// The rates of what a hardware store buys, in hundredths of a percent: another number is some other datum.
const vatRatesE2 = new Set([0, 1050, 2100, 2700]);

export const vatRateOf = (given: PercentSpec | undefined, row: RecipeRow): number | null => {
  if (given === undefined) return null;
  const { from, as } = typeof given === "string" ? { from: given, as: undefined } : given;
  const cell = readSource(from, row);
  if (cell === null) return null;
  const rateE2 = Math.round(readPercent(cell, as) * 100);
  if (!vatRatesE2.has(rateE2)) throw new RowError(`«${cellText(cell)}» no es una alícuota de IVA`);
  return rateE2;
};

const wholeUnits = (cell: SheetCell, decimal: Decimal): number => {
  const units = amountOrNull(cell, decimal) ?? -1;
  if (units < 0 || !Number.isInteger(units))
    throw new RowError(`«${cellText(cell)}» no dice cuántas unidades trae`);
  return units;
};

export const unitsOf = (source: Source | undefined, row: RecipeRow): number | null => {
  const cell = source === undefined ? null : readSource(source, row);
  if (!isFilled(cell)) return null;
  return wholeUnits(cell, row.decimal) || null;
};

// Two codes in one cell are two codes; a text that is no list of them stays as written.
export const barcodesOf = (sources: Source[] = [], row: RecipeRow): string[] =>
  sources.flatMap((source) => {
    const text = cellText(readSource(source, row));
    if (text === "") return [];
    const parts = text.split(/[\s,;/|]+/);
    return parts.every((part) => /^\d{8,14}$/.test(part)) ? parts : [text];
  });

// A price for more than one: «CIENTO», «x 100 mts», «Docena».
const severalIn = /\d|^(?:cientos?|cien|mil|millar(?:es)?|docenas?|gruesas?)\b/;

export const unitOf = ({ unit, price }: RecipeFields, row: RecipeRow): SaleUnit | null => {
  if (unit === undefined) return null;
  const cell = readSource(unit, row);
  const isSaid = typeof price === "object" && price.per !== undefined;
  if (!isSaid && severalIn.test(foldCell(cell)))
    throw new RowError(`«${cellText(cell)}» no es una unidad: el precio puede ser por varias`);
  return saleUnitIn(cell);
};

// RF-LP-11 RF-LP-13 RF-LP-16, ADR-0067 §1: the product of a row, as the recipe's fields say. What can not be read for sure is a
// RowError with its reason: the row counts as unread.
import type { ParsedList } from "../parsedList";
import { cellText } from "../cellText";
import { isFilled } from "./cleanCell";
import { holds } from "./holds";
import { listDay } from "./listDay";
import { priceOf, type PriceTerms } from "./priceOf";
import { amountOrNull, currencyOf } from "./readAmount";
import { readPercent } from "./readPercent";
import { RowError } from "./recipeError";
import type { RecipeRow } from "./reading";
import { readSource } from "./readSource";
import type { PercentSpec, PriceSpec, RecipeBlock, RecipeFields, Source } from "./recipeTypes";
import { saleUnitIn } from "./saleUnitIn";

type Product = ParsedList["products"][number];

// Says which datum failed, for whoever corrects the recipe.
const named = <Datum>(name: string, read: () => Datum): Datum => {
  try {
    return read();
  } catch (error) {
    if (error instanceof RowError) throw new RowError(`${name}: ${error.message}`);
    throw error;
  }
};

const textOf = (source: Source | undefined, row: RecipeRow): string | null =>
  source === undefined ? null : cellText(readSource(source, row)) || null;

const needed = (name: string, source: Source, row: RecipeRow): string => {
  const text = textOf(source, row);
  if (text === null) throw new RowError(`${name}: está vacío`);
  return text;
};

const vatRateOf = (given: PercentSpec | undefined, row: RecipeRow): number | null => {
  if (given === undefined) return null;
  const { from, as } = typeof given === "string" ? { from: given, as: undefined } : given;
  const cell = readSource(from, row);
  return cell === null ? null : Math.round(readPercent(cell, as) * 100);
};

const unitsOf = (source: Source | undefined, row: RecipeRow): number | null => {
  const units = source === undefined ? null : amountOrNull(readSource(source, row), row.decimal);
  return units !== null && Number.isInteger(units) && units > 0 ? units : null;
};

// Two codes in one cell are two codes; a text that is no list of them stays as written.
const barcodesOf = (sources: Source[] = [], row: RecipeRow): string[] =>
  sources.flatMap((source) => {
    const text = textOf(source, row);
    if (text === null) return [];
    const parts = text.split(/[\s,;/|]+/);
    return parts.every((part) => /^\d{8,14}$/.test(part)) ? parts : [text];
  });

const currencyIn = (currency: RecipeFields["currency"], row: RecipeRow): PriceTerms["currency"] => {
  const said = textOf(currency?.from, row);
  const known = said === null ? null : currencyOf(said);
  if (said !== null && known === null) throw new RowError(`currency: no se conoce «${said}»`);
  return known;
};

const isOfferRow = ({ when }: NonNullable<RecipeFields["offer"]>, row: RecipeRow): boolean =>
  when === undefined || holds(when, row);

const offerOf = (
  offer: RecipeFields["offer"],
  row: RecipeRow,
  price: (name: string, spec: PriceSpec) => number | null,
): Pick<Product, "offerPriceE4" | "offerUntilDay"> => {
  const none = { offerPriceE4: null, offerUntilDay: null };
  if (!offer || !isOfferRow(offer, row)) return none;
  const offerPriceE4 = price("offer", offer.price);
  if (offerPriceE4 === null || offer.until === undefined) return { ...none, offerPriceE4 };
  return { offerPriceE4, offerUntilDay: listDay(readSource(offer.until, row)) };
};

const checkRequired = (product: Product, required: RecipeBlock["required"] = []): void => {
  const missing = required.find((name) => !isFilled(String(product[name] ?? "")));
  if (missing !== undefined) throw new RowError(`${missing}: está vacío y la receta lo pide`);
};

export const readProduct = ({ fields, required }: RecipeBlock, given: RecipeRow): Product => {
  const row = { ...given, code: needed("code", fields.code, given) };
  const unitsPerPack = unitsOf(fields.unitsPerPack, row);
  const terms = {
    currency: currencyIn(fields.currency, row),
    rates: fields.currency?.rates ?? {},
    unitsPerPack,
  };
  const price = (name: string, spec: PriceSpec | undefined): number | null =>
    spec === undefined ? null : named(name, () => priceOf(spec, row, terms));
  const listPriceE4 = price("price", fields.price);
  if (listPriceE4 === null) throw new RowError("price: está vacío");
  const product: Product = {
    code: row.code,
    name: needed("name", fields.name, row),
    brand: textOf(fields.brand, row),
    presentation: textOf(fields.presentation, row),
    barcodes: barcodesOf(fields.barcodes, row),
    unitsPerPack,
    listPriceE4,
    supplierPriceE4: price("suggestedPrice", fields.suggestedPrice),
    vatRateE2: named("vatRate", () => vatRateOf(fields.vatRate, row)),
    quantityNote: textOf(fields.quantityNote, row),
    ...offerOf(fields.offer, row, price),
    unit: fields.unit === undefined ? null : saleUnitIn(readSource(fields.unit, row)),
    sheet: row.sheet.name,
  };
  checkRequired(product, required);
  return product;
};

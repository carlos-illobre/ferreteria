// RF-LP-11 RF-LP-13 RF-LP-16 RF-LP-22, ADR-0067 §1: the product of a row, as the recipe's fields say, and where each datum was.
// What can not be read for sure is a fault with its reason: the row counts as unread, and a person is asked for that datum
// (RF-LP-21). Without a code or a name there is no product: a RowError.
import type { ParsedList, ProductDatum, ProductPlace } from "../parsedList";
import { cellText } from "../cellText";
import { isFilled } from "./cleanCell";
import { holds } from "./holds";
import { listDay } from "./listDay";
import { priceOf, type PriceTerms } from "./priceOf";
import { currencyOf } from "./readAmount";
import { barcodesOf, unitOf, unitsOf, vatRateOf } from "./readData";
import { RowError } from "./recipeError";
import { placeIn, type RecipeRow } from "./reading";
import { readSource } from "./readSource";
import type { PriceSpec, RecipeBlock, RecipeFields, Source } from "./recipeTypes";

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

const currencyIn = (currency: RecipeFields["currency"], row: RecipeRow): PriceTerms["currency"] => {
  const said = textOf(currency?.from, row);
  const known = said === null ? null : currencyOf(said);
  if (said !== null && known === null) throw new RowError(`currency: no se conoce «${said}»`);
  return known;
};

const isOfferRow = ({ when }: NonNullable<RecipeFields["offer"]>, row: RecipeRow): boolean =>
  when === undefined || holds(when, row);

// An offer whose end can not be read would never end.
const untilOf = (until: Source | undefined, row: RecipeRow): string | null => {
  const cell = until === undefined ? null : readSource(until, row);
  const day = listDay(cell);
  if (day === null && isFilled(cell)) throw new RowError(`offer: «${cellText(cell)}» no es una fecha`);
  return day;
};

// Keeps where the amount was.
type PriceReader = (name: "price" | "offer" | null, spec: PriceSpec | undefined) => number | null;

const noOffer = { offerPriceE4: null, offerUntilDay: null };

const offerOf = (
  offer: RecipeFields["offer"],
  row: RecipeRow,
  price: PriceReader,
): Pick<Product, "offerPriceE4" | "offerUntilDay"> => {
  if (!offer || !isOfferRow(offer, row)) return noOffer;
  const offerPriceE4 = price("offer", offer.price);
  return offerPriceE4 === null ? noOffer : { offerPriceE4, offerUntilDay: untilOf(offer.until, row) };
};

// A datum of a product that could not be read.
export interface DatumFault {
  datum: ProductDatum;
  reason: string;
}

export interface ReadProduct {
  // What failed is null; its price, 0.
  product: Product;
  faults: DatumFault[];
}

const needs: Record<NonNullable<RecipeBlock["required"]>[number], ProductDatum> = {
  ...{ brand: "brand", presentation: "presentation", barcodes: "barcodes", unitsPerPack: "pack" },
  ...{ vatRateE2: "vat", quantityNote: "note", unit: "unit" },
};

const missingIn = ({ product, faults }: ReadProduct, required: RecipeBlock["required"] = []): DatumFault[] =>
  required
    .filter((name) => !isFilled(String(product[name] ?? "")))
    .map((name) => ({ datum: needs[name], reason: `${name}: está vacío y la receta lo pide` }))
    .filter(({ datum }) => faults.every((fault) => fault.datum !== datum));

type ReadDatum = <Datum>(datum: ProductDatum, read: () => Datum) => Datum | null;

interface Placing {
  read: ReadDatum;
  place: ProductPlace;
  faults: DatumFault[];
}

// Reads each datum and keeps the columns it came from, or why it could not.
const placing = (row: RecipeRow): Placing => {
  const place: ProductPlace = {
    row: placeIn(row.sheet, row.at, 0).row,
    ...{ price: null, offer: null, columns: {}, far: {} },
  };
  const faults: DatumFault[] = [];
  const tried = <Datum>(datum: ProductDatum, from: () => Datum): Datum | null => {
    try {
      return from();
    } catch (error) {
      if (!(error instanceof RowError) || datum === "code" || datum === "name") throw error;
      faults.push({ datum, reason: error.message });
      return null;
    }
  };
  const read: ReadDatum = (datum, from) => {
    row.seen.clear();
    row.farCells.length = 0;
    const value = tried(datum, from);
    const columns = [...row.seen].filter((column) => isFilled(row.cells[column]));
    row.seen.forEach((column) => row.side.columns.used.add(column));
    if (datum === "code") row.seen.forEach((column) => row.side.columns.codes.add(column));
    if (columns.length) place.columns[datum] = columns.map((column) => placeIn(row.sheet, 0, column).column);
    if (row.farCells.length) place.far[datum] = [...row.farCells];
    return value;
  };
  return { read, place, faults };
};

// From the prices, one is no pack.
const packShown = (source: Source | undefined, units: number | null): number | null =>
  typeof source === "object" && source.packFromPrices && units === 1 ? null : units;

const moneyOf = (
  { fields }: RecipeBlock,
  row: RecipeRow,
  { read, place }: Placing,
): Pick<Product, "unitsPerPack" | "listPriceE4" | "supplierPriceE4" | "offerPriceE4" | "offerUntilDay"> => {
  const units = read("pack", () => unitsOf(fields.unitsPerPack, row));
  const terms = { rates: fields.currency?.rates ?? {}, unitsPerPack: units };
  const price: PriceReader = (name, spec) => {
    if (spec === undefined) return null;
    const currency = currencyIn(fields.currency, row);
    const found = named(name ?? "suggestedPrice", () => priceOf(spec, row, { ...terms, currency }));
    if (found && name) place[name] = found.place;
    return found && found.e4;
  };
  const listPrice = (): number => {
    const priceE4 = price("price", fields.price);
    if (priceE4 === null) throw new RowError("price: está vacío");
    return priceE4;
  };
  return {
    unitsPerPack: packShown(fields.unitsPerPack, units),
    listPriceE4: read("price", listPrice) ?? 0,
    supplierPriceE4: read("suggested", () => price(null, fields.suggestedPrice)),
    ...(read("offer", () => offerOf(fields.offer, row, price)) ?? noOffer),
  };
};

export const readProduct = (block: RecipeBlock, given: RecipeRow): ReadProduct => {
  const { fields } = block;
  const placed = placing(given);
  const { read, place, faults } = placed;
  const row = { ...given, code: read("code", () => needed("code", fields.code, given)) as string };
  const product: Product = {
    code: row.code,
    name: read("name", () => needed("name", fields.name, row)) as string,
    brand: read("brand", () => textOf(fields.brand, row)),
    presentation: read("presentation", () => textOf(fields.presentation, row)),
    barcodes: read("barcodes", () => barcodesOf(fields.barcodes, row)) as string[],
    ...moneyOf(block, row, placed),
    vatRateE2: read("vat", () => named("vatRate", () => vatRateOf(fields.vatRate, row))),
    quantityNote: read("note", () => textOf(fields.quantityNote, row)),
    unit: read("unit", () => named("unit", () => unitOf(fields, row))),
    sheet: row.sheet.name,
    place,
  };
  return { product, faults: [...faults, ...missingIn({ product, faults }, block.required)] };
};

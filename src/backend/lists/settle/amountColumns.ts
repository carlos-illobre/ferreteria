// RF-LP-21 ADR-0067 §5: which cells of a product's row may be the datum that is asked about. A barcode, the number of the list, the VAT or a day are never
// a price, however much they look like an amount.
import type { ProductDatum, ProductPlace } from "../parsedList";
import { listDay } from "../recipe/listDay";
import { foldCell } from "../recipe/foldText";
import { shownNumbers } from "../seen/shownNumbers";
import type { Product } from "./causeTypes";
import { amountAt, titleOver, withCell } from "./cellChoice";
import type { Settling } from "./settling";

const neverPrice =
  /(?:^|[^a-z])ids?(?:$|[^a-z])|cod|barra|\bean\b|\bupc\b|\bsku\b|%|alicuota|fecha|vigen|vence|hasta|stock/;
const pricy =
  /precio|importe|costo|neto|lista|contado|gremio|oferta|publico|final|sugerido|valor|pvp|tarifa|\$/;
const taxed = /\biva\b/;

const others: ProductDatum[] = ["code", "name", "brand", "barcodes", "vat", "pack", "presentation", "unit"];
const mostRows = 300;
const nearlyAll = 0.9;

interface Column {
  tab: string;
  column: number;
  row: number;
}

const numbersIn = ({ seen }: Settling, { tab, column }: Column): number[] =>
  (seen.tabs.find(({ name }) => name === tab)?.rows ?? []).slice(0, mostRows).flatMap(({ n }) => {
    const text = seen.textAt({ tab, row: n, column }) ?? "";
    const [only, another] = shownNumbers(text, seen.marksOf({ tab, row: n, column }));
    return only && !another ? [only.value] : [];
  });

const isMostly = (values: number[], holds: (value: number) => boolean): boolean =>
  values.length > 2 && values.filter(holds).length >= values.length * nearlyAll;

// Without a title that says it: long numbers are barcodes, and the same one in every row is the list's.
const looksLikeAmounts = (values: number[]): boolean =>
  !isMostly(values, (value) => Number.isInteger(value) && value >= 10_000_000) &&
  !isMostly(values, (value) => value === values[0]);

const counted = /cant|bulto|caja|unid|pack|paquete/;
const isCount = (values: number[]): boolean =>
  isMostly(values, (value) => Number.isInteger(value) && value <= 10_000);

const isTitled = (title: string): boolean | null => {
  if (neverPrice.test(title)) return false;
  if (pricy.test(title)) return true;
  return taxed.test(title) ? false : null;
};

const isAmountColumn = (values: number[], isCounted: boolean): boolean =>
  looksLikeAmounts(values) && !(isCounted && isCount(values));

const columnsOf = (place: ProductPlace, data: ProductDatum[]): Set<number> =>
  new Set(data.flatMap((datum) => place.columns[datum] ?? []));

const mayBePrice = (settling: Settling, product: Product, at: Column): boolean => {
  const place = product.place as ProductPlace;
  if (place.price?.cells.some(({ column }) => column === at.column)) return true;
  if (columnsOf(place, others).has(at.column)) return false;
  if (listDay(settling.seen.textAt(at) ?? "")) return false;
  const title = foldCell(titleOver(settling, at));
  return isTitled(title) ?? isAmountColumn(numbersIn(settling, at), counted.test(title));
};

const money = new Set<ProductDatum | "product">(["price", "offer"]);

// The places of its row, from 0, with one number that may be it.
export const columnsFor = (settling: Settling, product: Product, datum: ProductDatum): number[] => {
  const { sheet: tab, place } = product;
  if (!place) return [];
  const { row } = place;
  const cells = settling.seen.rowAt(tab, row) ?? [];
  return cells
    .map(({ column }) => column)
    .filter((column) => amountAt(settling, { tab, row, column }) !== null)
    .filter((column) =>
      money.has(datum)
        ? mayBePrice(settling, product, { tab, row, column })
        : withCell(settling, product, { datum, choice: { kind: "cell", title: null, column } }) !== null &&
          !columnsOf(place, ["code", "barcodes"]).has(column),
    );
};

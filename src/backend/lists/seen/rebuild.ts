// RF-LP-22 ADR-0067 §8: the sheet rebuilt from what the system will use, and compared with the original as a person sees it, cell by
// cell. It starts from the numbers, never from a text kept from the sheet, so it can not repeat a mistake of the reading. What it
// does not see is the meaning: the suggested price taken as the cost rebuilds just as well.
import type { AmountPlace, CellPlace, ParsedList, ProductDatum } from "../parsedList";
import type { SeenCells } from "./seenBook";
import {
  showsAmount,
  showsCode,
  showsNumbers,
  showsPercent,
  showsText,
  showsUnits,
  type ShownCell,
} from "./shownDatum";

type Product = ParsedList["products"][number];

// What is compared of a product: read from the sheet or, once saved, from the database.
export type UsedProduct = Pick<
  Product,
  | ("code" | "name" | "brand" | "presentation" | "unitsPerPack" | "listPriceE4" | "vatRateE2")
  | ("quantityNote" | "offerPriceE4" | "offerUntilDay" | "sheet")
> & { place?: Product["place"] | undefined };

export interface Mismatch {
  code: string;
  datum: ProductDatum;
  // What a person sees there; null: nothing, or it is hidden.
  seen: string | null;
}

export interface Rebuilt {
  cellCount: number;
  mismatches: Mismatch[];
}

const dayText = (day: string): string => day.split("-").reverse().slice(0, 2).join("/");

// null: the product does not have it, so there is no cell to write.
type Writer = (product: UsedProduct) => ((cells: ShownCell[]) => boolean) | null;
const written = <Value>(value: Value | null, shows: (cells: ShownCell[], value: Value) => boolean) =>
  value === null ? null : (cells: ShownCell[]) => shows(cells, value);

const amountOf = (e4: number | null, place: AmountPlace | null | undefined) =>
  written(e4, (cells, value: number) =>
    showsAmount(cells, { e4: value, scale: (place as AmountPlace).scale }),
  );

const writers: Partial<Record<ProductDatum, Writer>> = {
  code: ({ code }) => written(code, showsCode),
  name: ({ name }) => written(name, showsText),
  brand: ({ brand }) => written(brand, showsText),
  presentation: ({ presentation }) => written(presentation, showsText),
  pack: ({ unitsPerPack }) => written(unitsPerPack, showsUnits),
  price: ({ listPriceE4, place }) => amountOf(listPriceE4, place?.price),
  vat: ({ vatRateE2 }) => written(vatRateE2, showsPercent),
  note: ({ quantityNote }) => written(quantityNote, showsNumbers),
  offer: ({ offerPriceE4, place }) => amountOf(offerPriceE4, place?.offer),
};

// The columns of its row and the cells of other tables.
const dataCells = ({ place, sheet: tab }: UsedProduct, datum: ProductDatum): CellPlace[] => {
  if (!place) return [];
  const { row, columns, far } = place;
  const own = (columns[datum] ?? []).map((column) => ({ tab, row, column }));
  return own.concat(far[datum] ?? []);
};

// Its amounts say exactly which cells.
const amounts = new Set<ProductDatum>(["price", "offer"]);
const cellsOf = (product: UsedProduct, datum: ProductDatum): CellPlace[] => {
  if (!amounts.has(datum)) return dataCells(product, datum);
  return product.place?.[datum as "price" | "offer"]?.cells ?? [];
};

// Without them, nobody could check it.
const neededData = new Set<ProductDatum>(["code", "name", "price", "offer"]);

const shownCells = (seen: SeenCells, places: CellPlace[]): ShownCell[] =>
  places.flatMap((place) => {
    const text = seen.textAt(place);
    return text === null ? [] : [{ text, marks: seen.marksOf(place) }];
  });

const textIn = (cells: ShownCell[]): string | null => cells.map(({ text }) => text).join(" · ") || null;

const isShown = (cells: ShownCell[], shows: (cells: ShownCell[]) => boolean): boolean =>
  cells.length > 0 && shows(cells);

const nothing: Rebuilt = { cellCount: 0, mismatches: [] };

const rebuildDatum = (
  seen: SeenCells,
  product: UsedProduct,
  [datum, writer]: [ProductDatum, Writer],
): Rebuilt => {
  const shows = writer(product);
  const places = cellsOf(product, datum);
  // One that comes from a heading or from the recipe itself has no cell.
  const isWritten = places.length > 0 || neededData.has(datum);
  if (!shows || !isWritten) return nothing;
  const cells = shownCells(seen, places);
  const isSame = isShown(cells, shows);
  return {
    cellCount: Math.max(1, places.length),
    mismatches: isSame ? [] : [{ code: product.code, datum, seen: textIn(cells) }],
  };
};

const untilMismatch = (seen: SeenCells, product: UsedProduct): Mismatch[] => {
  const { offerUntilDay: day, code } = product;
  const cells = shownCells(seen, dataCells(product, "offer"));
  if (day === null || showsNumbers(cells, dayText(day).replace("/", " "))) return [];
  return [{ code, datum: "offer", seen: textIn(cells) }];
};

export const rebuild = (seen: SeenCells, products: UsedProduct[]): Rebuilt => {
  const data = Object.entries(writers) as [ProductDatum, Writer][];
  const total: Rebuilt = { cellCount: 0, mismatches: [] };
  for (const product of products) {
    for (const datum of data) {
      const { cellCount, mismatches } = rebuildDatum(seen, product, datum);
      total.cellCount += cellCount;
      total.mismatches.push(...mismatches);
    }
    total.mismatches.push(...untilMismatch(seen, product));
  }
  return total;
};

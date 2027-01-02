// RF-LP-22 ADR-0067 §8: the sheet rebuilt from what the system will use, and compared with the original as a person sees it, cell by
// cell. It starts from the numbers, never from a text kept from the sheet, so it can not repeat a mistake of the reading. What it
// does not see is the meaning: the suggested price taken as the cost rebuilds just as well.
import type { CellPlace, ParsedList, ProductDatum } from "../parsedList";
import type { TableColumns } from "../recipe/accounts";
import { foldText } from "../recipe/foldText";
import { placeIn } from "../recipe/reading";
import type { SeenBook } from "./seenBook";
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
  | ("quantityNote" | "offerPriceE4" | "offerUntilDay" | "sheet" | "place")
>;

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

const amountOf = (e4: number | null, place: { scale: number } | null | undefined) =>
  written(e4, (cells, value: number) => showsAmount(cells, { e4: value, scale: place?.scale ?? 1 }));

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

const ownCells = ({ place, sheet: tab }: UsedProduct, datum: ProductDatum): CellPlace[] =>
  (place?.columns[datum] ?? []).map((column) => ({ tab, row: place?.row as number, column }));

// Its amounts say exactly which cells; the rest, the columns of its row and the cells of other tables.
const cellsOf = (product: UsedProduct, datum: ProductDatum): CellPlace[] => {
  const { place } = product;
  if (datum === "price" || datum === "offer") return place?.[datum]?.cells ?? [];
  return [...ownCells(product, datum), ...(place?.far[datum] ?? [])];
};

// Without them, nobody could check it.
const neededData = new Set<ProductDatum>(["code", "name", "price", "offer"]);

const shownCells = (seen: SeenBook, places: CellPlace[]): ShownCell[] =>
  places.flatMap((place) => {
    const text = seen.textAt(place);
    return text === null ? [] : [{ text, marks: seen.marksOf(place) }];
  });

const rebuildDatum = (
  seen: SeenBook,
  product: UsedProduct,
  [datum, writer]: [ProductDatum, Writer],
): Rebuilt => {
  const shows = writer(product);
  const places = cellsOf(product, datum);
  // One that comes from a heading or from the recipe itself has no cell.
  if (!shows || (!places.length && !neededData.has(datum))) return { cellCount: 0, mismatches: [] };
  const cells = shownCells(seen, places);
  const cellCount = Math.max(1, places.length);
  if (cells.length && shows(cells)) return { cellCount, mismatches: [] };
  const text = cells.map((cell) => cell.text).join(" · ") || null;
  return { cellCount, mismatches: [{ code: product.code, datum, seen: text }] };
};

const untilMismatch = (seen: SeenBook, product: UsedProduct): Mismatch[] => {
  const { offerUntilDay: day, code } = product;
  const cells = shownCells(seen, [...ownCells(product, "offer"), ...(product.place?.far.offer ?? [])]);
  if (day === null || showsNumbers(cells, dayText(day).replace("/", " "))) return [];
  return [{ code, datum: "offer", seen: cells.map(({ text }) => text).join(" · ") || null }];
};

export const rebuild = (seen: SeenBook, products: UsedProduct[]): Rebuilt => {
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

// The titles of the columns with a datum that the view does not show over its rows.
export const unseenTitles = (seen: SeenBook, tables: TableColumns[]): string[] =>
  tables.flatMap(({ sheet, at, height, titles, used }) =>
    [...used].flatMap((column) => {
      const title = titles.get(column);
      if (title === undefined) return [];
      const shown = Array.from({ length: height }, (_, down) =>
        seen.textAt(placeIn(sheet, at + down, column)),
      );
      return shown.some((text) => text !== null && foldText(text) === foldText(title)) ? [] : [title];
    }),
  );

// ADR-0067 §6 §9: «Importar con el lector de antes»: while nobody loaded the AI's key, a person may choose it when an old reader knows
// the format. It says no place, so each product is looked for in the sheet by its code and its price: from there on, the list passes
// the same questions as any other.
import type { SheetBook } from "@backend/app/readBook";
import type { ParsedList, ProductPlace } from "../parsedList";
import { lostIn } from "../recipe/runRecipe";
import { foldCell } from "../recipe/foldText";
import type { RecipeReading } from "../recipe/runRecipe";
import { groupBy } from "../settle/settling";
import { readerLeft, type KnownFormat } from "./readerAccounts";
import type { SeenBook, SeenCell } from "../seen/seenBook";
import { showsAmount, showsCode } from "../seen/shownDatum";

interface Seen {
  book: SheetBook;
  seen: SeenBook;
}

type Product = ParsedList["products"][number];

// The rows of each sheet, by the text of each of their cells.
const rowsByText = (book: SheetBook): Map<string, number[]> => {
  const found = new Map<string, number[]>();
  for (const { name, rows, start } of book)
    rows.forEach((cells, at) => {
      for (const cell of new Set(cells.map(foldCell))) {
        const key = `${name} ${cell}`;
        found.set(key, [...(found.get(key) ?? []), at + 1 + (start?.row ?? 0)]);
      }
    });
  return found;
};

// main: the column nearly all its prices are in; another cell with the same amount says nothing of what that one shows.
const placeIn = (
  seen: SeenBook,
  product: Product,
  { row, main }: { row: number; main?: number | undefined },
): ProductPlace | null => {
  const { sheet: tab, code, listPriceE4 } = product;
  const cells = seen.rowAt(tab, row) ?? [];
  const shownOf = ({ text, column }: SeenCell) => [{ text, marks: seen.marksOf({ tab, row, column }) }];
  const codeCell = cells.find((cell) => showsCode(shownOf(cell), code));
  const isOfPrices = (cell: SeenCell): boolean => cell !== codeCell && (main ?? cell.column) === cell.column;
  const priceCell = cells
    .filter(isOfPrices)
    .find((cell) => showsAmount(shownOf(cell), { e4: listPriceE4, scale: 1 }));
  if (!codeCell || !priceCell) return null;
  const place = { tab, row, column: priceCell.column };
  // Its name may be put together from several.
  const texts = cells.filter((cell) => cell !== codeCell && !cell.isNumber);
  return {
    ...{ row, price: { cells: [place], scale: 1 }, offer: null, far: {} },
    columns: {
      ...{ code: [codeCell.column], price: [priceCell.column] },
      name: texts.map(({ column }) => column),
    },
  };
};

// Of each tab, the rows with the code of one of its products.
const rowsOf = (products: Product[], rows: Map<string, number[]>): Map<string, Set<number>> => {
  const found = new Map<string, Set<number>>();
  for (const { sheet, code } of products) {
    const own = found.get(sheet) ?? new Set<number>();
    for (const row of rows.get(`${sheet} ${foldCell(code)}`) ?? []) own.add(row);
    found.set(sheet, own);
  }
  return found;
};

const mainColumn = (products: Product[]): number | undefined => {
  const columns = products.flatMap(({ place }) => place?.price?.cells ?? []).map(({ column }) => column);
  const [most] = [...groupBy(columns, String).values()].sort((one, other) => other.length - one.length);
  return most?.[0];
};

export const byReader = ({ book, seen }: Seen, list: ParsedList, format: KnownFormat): RecipeReading => {
  const rows = rowsByText(book);
  const placed = (main?: number): Product[] =>
    list.products.map((product) => {
      const own = rows.get(`${product.sheet} ${foldCell(product.code)}`) ?? [];
      const [place] = own.flatMap((row) => placeIn(seen, product, { row, main }) ?? []);
      return place ? { ...product, place } : product;
    });
  const products = placed(mainColumn(placed()));
  return {
    list: { ...list, products },
    ...readerLeft(book, format, rowsOf(products, rows)),
    ...{ unread: [], skipped: [], lostRows: lostIn(book) },
  };
};

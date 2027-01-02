// Tests only: the invented samples, read by the two readers in this same process (hundreds of files: a process for each would take
// minutes) and settled against the list they make.
import { readFileSync } from "node:fs";
import { runInThisContext } from "node:vm";
import * as xlsx from "xlsx";
import bookCode from "@backend/app/bookReader.cjs?raw";
import type { SheetBook } from "@backend/app/readBook";
import { sheetLimits } from "@backend/app/sheetLimits";
import type { SheetViewTab } from "@backend/app/sheetView";
import viewCode from "@backend/app/viewReader.cjs?raw";
import type { SheetJob } from "../apart/chooseRecipe";
import rawCode from "../otherReader/rawCells.cjs?raw";
import type { RawTab } from "../otherReader/rawTypes";
import { readerList } from "../readerList";
import type { Recipe } from "../recipe/recipeTypes";
import { runRecipe } from "../recipe/runRecipe";
import { erpaRecipe } from "../recipes/erpaRecipe";
import { ixnovaRecipe } from "../recipes/ixnovaRecipe";
import { threeGeRecipe } from "../recipes/threeGeRecipeFixture";
import { seenBook } from "../seen/seenBook";
import type { ProductPlace } from "../parsedList";
import type { Ruling } from "./causeTypes";
import type { InForce } from "./inForce";
import { settleSheet, type SettledSheet } from "./settleSheet";

export interface Sample {
  name: string;
  file: string;
  recipe: Recipe;
  rulings: Ruling[];
  // Its table: the row of the header, from 0, and the columns mutations look for.
  tab: string;
  head: number;
  columns: { code: number; name: number; price: number; other: number; pack: number };
}

export const samples: Sample[] = [
  {
    ...{ name: "ERPA", file: "Lista ERPA.xlsx", recipe: erpaRecipe.recipe, tab: "Principal", head: 0 },
    rulings: erpaRecipe.rulings,
    columns: { code: 2, name: 8, price: 9, other: 10, pack: 4 },
  },
  {
    ...{ name: "IXNOVA", file: "lista_precios_ixnova_14-8-2026.xlsx", recipe: ixnovaRecipe.recipe },
    rulings: ixnovaRecipe.rulings,
    ...{ tab: "Lista de precios", head: 7, columns: { code: 1, name: 2, price: 4, other: 3, pack: 3 } },
  },
  {
    ...{ name: "3GE", file: "Lista 3GE 26-08-26.xlsx", recipe: threeGeRecipe, rulings: [] },
    ...{ tab: "Lista", head: 0, columns: { code: 0, name: 1, price: 2, other: 4, pack: 3 } },
  },
];

type Reader = (...given: [library: typeof xlsx, file: unknown, limits: unknown, add: () => void]) => unknown;

const readerOf = (code: string): Reader =>
  runInThisContext(`(() => { const before = globalThis.readSheet; ${code};
    const read = globalThis.readSheet; globalThis.readSheet = before; return read; })()`) as Reader;
const [book, view] = [readerOf(bookCode), readerOf(viewCode)];

runInThisContext(`{ ${rawCode} }`);
const kept = globalThis as unknown as { rawTabs: RawTab[] };

export interface BothReadings extends Pick<SheetJob, "book" | "raw" | "other"> {
  tabs: SheetViewTab[];
}

// The second program is another process: its tests ask it (otherReader/), and these are trials.
export const readBoth = (bytes: Uint8Array): BothReadings => {
  const read = (reader: Reader): unknown =>
    reader(xlsx, { data: Buffer.from(bytes), type: "buffer" }, sheetLimits, () => undefined);
  const cells = read(book) as SheetBook;
  return { book: cells, raw: kept.rawTabs, tabs: read(view) as SheetViewTab[], other: null };
};

export const sampleBytes = ({ file }: Sample): Uint8Array => readFileSync(`docs/analisis/muestras/${file}`);

export const settleFile = (
  { recipe, rulings, file }: Sample,
  bytes: Uint8Array,
  // A first list has none, and its questions.
  { inForce, isNewFormat = false }: { inForce: InForce | null; isNewFormat?: boolean },
): SettledSheet => {
  const { book: read, tabs } = readBoth(bytes);
  const second = readerList(read, file);
  return settleSheet({
    ...{
      book: read,
      reading: runRecipe(recipe, read, file),
      seen: seenBook(tabs),
      inForce,
      rulings,
      others: {},
    },
    second: second && { by: "reader", list: second.list },
    isNewFormat,
    day: null,
  });
};

export const inForceOf = ({ products, isWithVat, looseTexts }: SettledSheet): InForce => ({
  ...{ importId: "i", uploadedAt: "2026-12-01T12:00:00.000Z" },
  ...{ day: null, importedAt: "2026-12-01T12:00:00.000Z", isWithVat: isWithVat ?? false },
  ...{ fileHash: null, symbolicE4: 10_000, looseTexts },
  products: products.map((product) => ({
    ...{ code: product.code, name: product.name, brand: product.brand, priceE4: product.listPriceE4 },
    ...{ barcodes: product.barcodes },
    ...{ suggestedE4: product.supplierPriceE4, vatRateE2: product.vatRateE2 },
    ...{ offerE4: product.offerPriceE4, unitsPerPack: product.unitsPerPack },
    ...{ sheet: product.sheet, row: (product.place as ProductPlace).row },
  })),
});

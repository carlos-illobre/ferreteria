// RF-LP-20 RF-LP-21 RF-LP-22 ADR-0067 §4 §8: all that is done with a supplier's file, in the process apart: whose list it is, its two
// readings, and every doubt against what a person sees in it and what is in force. Plain data in, plain data out (jobTypes.ts).
import type { SheetViewTab } from "@backend/app/sheetView";
import type { CellPlace, ParsedList, ProductDatum, ProductPlace } from "../parsedList";
import { checkReaders } from "../otherReader/checkReaders";
import { dayInName } from "../dayInName";
import { readerList } from "../readerList";
import type { Recipe } from "../recipe/recipeTypes";
import type { RecipeReading } from "../recipe/runRecipe";
import { seenBook, type SeenBook } from "../seen/seenBook";
import type { SecondList } from "../settle/differenceCauses";
import type { Product, Ruling } from "../settle/causeTypes";
import { settleSheet, type SettledSheet, type SheetToSettle } from "../settle/settleSheet";
import { chooseRecipe, tryRun, type Read, type SheetJob } from "./chooseRecipe";
import { byReader } from "./byReader";
import type { JobRecipe, ReadSheet, SheetJobAnswer, SheetOutcome, ShownCellAt } from "./jobTypes";

// What the second one could not read of a product is a difference, unless a person already said it.
const listWith = (recipe: Recipe, job: SheetJob): ParsedList | null => {
  const reading = tryRun(recipe, job);
  if (typeof reading === "string") return null;
  const { list, unread } = reading;
  const products = [...list.products, ...unread.flatMap(({ product }) => product ?? [])];
  return products.length ? { ...list, products } : null;
};

const readerOf = ({ book, fileName }: SheetJob, seen: SeenBook, formatId: string): SecondList | null => {
  const reader = readerList(book, fileName);
  if (reader?.formatId !== formatId) return null;
  return { by: "reader", list: byReader({ book, seen }, reader.list, reader.format).list };
};

const secondOf = (job: SheetJob, seen: SeenBook, { second, formatId }: JobRecipe): SecondList | null => {
  if (!second) return readerOf(job, seen, formatId);
  const list = listWith(second, job);
  return list && { by: "recipe", list };
};

// Told to the AI that writes the recipe.
const mostLeft = 50;

const data: ProductDatum[] = ["code", "name", "brand", "presentation", "pack", "vat", "note"];

// Every cell a product's data came from; one that is sure has its place.
const cellsOf = ({ place: known, sheet: tab }: Product): CellPlace[] => {
  const place = known as ProductPlace;
  const own = [...data, "offer" as const].flatMap((datum) => [
    ...(place.columns[datum] ?? []).map((column) => ({ tab, row: place.row, column })),
    ...(place.far[datum] ?? []),
  ]);
  return [...own, ...[place.price, place.offer].flatMap((amount) => amount?.cells ?? [])];
};

// The cells of the sheet each product came from, as they are seen.
const shownCells = (seen: SeenBook, products: Product[]): ShownCellAt[] =>
  products
    .flatMap(cellsOf)
    .map((cell) => ({ ...cell, text: seen.textAt(cell) as string, marks: [...seen.marksOf(cell)] }));

interface Settled {
  settled: SettledSheet;
  recipe: Pick<JobRecipe, "id" | "formatId">;
  supplier: string;
  second: SecondList | null;
  reading: RecipeReading;
  seen: SeenBook;
  rulings: Ruling[];
}

type Unread = ReadSheet["unread"];

// Once answered, a row with its price is read; and a new product that was left out is said, as it is in no other list of the result.
const unreadOf = ({ reading, settled }: Settled): Unread => {
  // While something is asked, nothing was loaded yet.
  const loaded = new Set(settled.state === "sure" ? settled.products.map(({ code }) => code) : []);
  const left = new Map(settled.leftOut.map((product) => [product.code, product]));
  const unread = reading.unread
    .filter(({ product }) => !product || !(loaded.has(product.code) || left.has(product.code)))
    .map(({ sheet, row, reason }) => ({ sheet, row, reason }));
  const reason = "Producto nuevo que quedó afuera por lo que contestaron";
  const out = [...left.values()].map(({ sheet, place }) => ({ sheet, row: place?.row ?? 0, reason }));
  return [...unread, ...out];
};

const answerOf = (job: SheetJob, settling: Settled): SheetOutcome => {
  const { settled, recipe, supplier, second, reading, seen, rulings } = settling;
  const { causes, ...rest } = settled;
  const { left, leftColumns } = reading;
  const sheet: ReadSheet = {
    ...rest,
    ...{ formatId: recipe.formatId, recipeId: recipe.id, supplier, secondBy: second?.by ?? null },
    readers: checkReaders({ raw: job.raw, other: job.other, seen: seen.tabs, left, leftColumns, rulings }),
    causeKinds: causes.map(({ kind }) => kind),
    shown: settled.state === "sure" ? shownCells(seen, settled.products) : [],
    left: reading.left.slice(0, mostLeft),
    unread: unreadOf(settling),
  };
  return { kind: "read", sheet };
};

const inForceOf = (job: SheetJob, supplier: string): Pick<SheetToSettle, "inForce" | "others"> => {
  const { [supplier]: inForce = null, ...others } = job.inForce;
  return { inForce, others };
};

const settleRead = (job: SheetJob, tabs: SheetViewTab[], { recipe, reading }: Read): SheetOutcome => {
  const { supplier } = recipe.recipe;
  const seen = seenBook(tabs);
  const second = secondOf(job, seen, recipe);
  const { inForce, others } = inForceOf(job, supplier);
  const rulings = [...recipe.rulings, ...job.rulings];
  const settled = settleSheet({
    ...{ book: job.book, reading, seen, second, inForce, others, rulings },
    isNewFormat: job.isDraft || !inForce,
    day: dayInName(job.fileName),
  });
  return answerOf(job, { settled, recipe, supplier, second, reading, seen, rulings });
};

const settleByReader = (job: SheetJob, tabs: SheetViewTab[]): SheetOutcome | null => {
  const reader = readerList(job.book, job.fileName);
  if (!reader) return null;
  const { formatId, list, format } = reader;
  const seen = seenBook(tabs);
  const reading = byReader({ book: job.book, seen }, list, format);
  const second: SecondList = { by: "reader", list };
  const { inForce, others } = inForceOf(job, list.supplier);
  const settled = settleSheet({
    ...{ book: job.book, reading, seen, second, inForce, others, rulings: job.rulings },
    isNewFormat: !inForce,
    day: dayInName(job.fileName),
  });
  return answerOf(job, {
    rulings: job.rulings,
    settled,
    recipe: { id: null, formatId },
    supplier: list.supplier,
    second,
    reading,
    seen,
  });
};

const outcomeOf = (job: SheetJob): SheetOutcome => {
  const { tabs } = job;
  if (!tabs) return { kind: "hidden" };
  const byOldReader = job.isByReader ? settleByReader(job, tabs) : null;
  if (byOldReader) return byOldReader;
  const chosen = chooseRecipe(job);
  return "kind" in chosen ? chosen : settleRead(job, tabs, chosen);
};

export const sheetJob = (job: SheetJob): SheetJobAnswer => ({
  ...outcomeOf(job),
  sizes: job.book.map(({ name, rows }) => ({ name, rows: rows.length })),
});

// RF-LP-20 RF-LP-21 RF-LP-22 ADR-0067 §4 §8: all that is done with a supplier's file, in the process apart: whose list it is, its two
// readings, and every doubt against what a person sees in it and what is in force. Plain data in, plain data out (jobTypes.ts).
import type { SheetBook } from "@backend/app/readBook";
import type { SheetViewTab } from "@backend/app/sheetView";
import type { CellPlace, ParsedList, ProductDatum } from "../parsedList";
import { readerList } from "../readerList";
import { RecipeError } from "../recipe/recipeError";
import type { Recipe } from "../recipe/recipeTypes";
import { runRecipe, type RecipeReading } from "../recipe/runRecipe";
import { seenBook, type SeenBook } from "../seen/seenBook";
import type { SecondList } from "../settle/differenceCauses";
import type { Product } from "../settle/causeTypes";
import { settleSheet, type SettledSheet } from "../settle/settleSheet";
import { chooseRecipe, type Read, type SheetJob } from "./chooseRecipe";
import { byReader } from "./byReader";
import type { JobRecipe, ReadSheet, SheetJobAnswer, SheetOutcome, ShownCellAt } from "./jobTypes";

const secondOf = (
  { book, fileName }: SheetJob,
  seen: SeenBook,
  { second, formatId }: JobRecipe,
): SecondList | null => {
  if (!second) {
    const reader = readerList(book, fileName);
    if (reader?.formatId !== formatId) return null;
    return { by: "reader", list: byReader(book, seen, reader.list).list };
  }
  const read = listWith(second, book, fileName);
  return read && { by: "recipe", list: read };
};

function listWith(recipe: Recipe, book: SheetBook, fileName: string): ParsedList | null {
  try {
    const { list, unread } = runRecipe(recipe, book, fileName);
    // What it could not read of a product is a difference, unless a person already said it.
    const products = [...list.products, ...unread.flatMap(({ product }) => product ?? [])];
    return products.length ? { ...list, products } : null;
  } catch (error) {
    if (error instanceof RecipeError) return null;
    throw error;
  }
}

// Told to the AI that writes the recipe.
const mostLeft = 50;

const data: ProductDatum[] = ["code", "name", "brand", "presentation", "pack", "vat", "note"];

// Every cell a product's data came from.
const cellsOf = ({ place, sheet: tab }: Product): CellPlace[] => {
  if (!place) return [];
  const own = [...data, "offer" as const].flatMap((datum) => [
    ...(place.columns[datum] ?? []).map((column) => ({ tab, row: place.row, column })),
    ...(place.far[datum] ?? []),
  ]);
  return [...own, ...[place.price, place.offer].flatMap((amount) => amount?.cells ?? [])];
};

// The cells of the sheet each product came from, as they are seen.
const shownCells = (seen: SeenBook, products: Product[]): ShownCellAt[] =>
  products.flatMap(cellsOf).flatMap((cell) => {
    const text = seen.textAt(cell);
    return text === null ? [] : [{ ...cell, text, marks: [...seen.marksOf(cell)] }];
  });

interface Settled {
  settled: SettledSheet;
  recipe: Pick<JobRecipe, "id" | "formatId">;
  supplier: string;
  second: SecondList | null;
  reading: RecipeReading;
  seen: SeenBook;
}

const answerOf = ({ settled, recipe, supplier, second, reading, seen }: Settled): SheetOutcome => {
  const { causes, ...rest } = settled;
  const sheet: ReadSheet = {
    ...rest,
    ...{ formatId: recipe.formatId, recipeId: recipe.id, supplier, secondBy: second?.by ?? null },
    causeKinds: causes.map(({ kind }) => kind),
    shown: settled.state === "sure" ? shownCells(seen, settled.products) : [],
    left: reading.left.slice(0, mostLeft),
    unread: reading.unread.map(({ sheet: tab, row, reason }) => ({ sheet: tab, row, reason })),
  };
  return { kind: "read", sheet };
};

const settleRead = (job: SheetJob, tabs: SheetViewTab[], { recipe, reading }: Read): SheetOutcome => {
  const { supplier } = recipe.recipe;
  const seen = seenBook(tabs);
  const second = secondOf(job, seen, recipe);
  const inForce = job.inForce[supplier] ?? null;
  const settled = settleSheet({
    ...{ book: job.book, reading, seen, second, inForce },
    rulings: [...recipe.rulings, ...job.rulings],
    isNewFormat: job.isDraft || !inForce,
  });
  return answerOf({ settled, recipe, supplier, second, reading, seen });
};

const settleByReader = (job: SheetJob, tabs: SheetViewTab[]): SheetOutcome | null => {
  const reader = readerList(job.book, job.fileName);
  if (!reader) return null;
  const { formatId, list } = reader;
  const seen = seenBook(tabs);
  const reading = byReader(job.book, seen, list);
  const second: SecondList = { by: "reader", list };
  const inForce = job.inForce[list.supplier] ?? null;
  const settled = settleSheet({
    ...{ book: job.book, reading, seen, second, inForce, rulings: job.rulings },
    isNewFormat: !inForce,
  });
  return answerOf({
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

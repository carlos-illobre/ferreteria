// RF-LP-20 RF-LP-21 RF-LP-22 ADR-0067 §4 §8: all that is done with a supplier's file, in the process apart: whose list it is, its two
// readings, and every doubt against what a person sees in it and what is in force. Plain data in, plain data out (jobTypes.ts).
import type { SheetBook } from "@backend/app/readBook";
import type { SheetViewTab } from "@backend/app/sheetView";
import { importRules } from "../importRules";
import type { ParsedList, ProductDatum } from "../parsedList";
import { readerList } from "../readerList";
import { RecipeError } from "../recipe/recipeError";
import type { Recipe } from "../recipe/recipeTypes";
import { runRecipe, type RecipeReading } from "../recipe/runRecipe";
import { isOfFormat } from "../recipe/tableColumns";
import { seenBook, type SeenBook } from "../seen/seenBook";
import type { SecondList } from "../settle/differenceCauses";
import type { Product } from "../settle/causeTypes";
import { sameCodes } from "../settle/sameCodes";
import { settleSheet, type SettledSheet } from "../settle/settleSheet";
import { byReader } from "./byReader";
import type {
  JobRecipe,
  ReadSheet,
  SheetJobAnswer,
  SheetJobInput,
  SheetOutcome,
  ShownCellAt,
} from "./jobTypes";

export interface SheetJob extends SheetJobInput {
  book: SheetBook;
  // null: it can not be shown.
  tabs: SheetViewTab[] | null;
}

interface Read {
  recipe: JobRecipe;
  reading: RecipeReading;
}

// Whether the list has most of what its supplier has in force: two may write the same titles.
const hasItsProducts = ({ inForce }: SheetJob, { recipe, reading }: Read): boolean => {
  const codes = (inForce[recipe.recipe.supplier]?.products ?? []).map(({ code }) => code);
  const found = reading.list.products.map(({ code }) => code);
  const [same, own] = [sameCodes(codes, found), new Set(found)];
  const kept = codes.filter((code) => own.has(same(code))).length;
  return codes.length > 0 && kept >= codes.length * importRules.keptShare;
};

const tryRecipe = ({ book, fileName }: SheetJob, recipe: JobRecipe): Read | string => {
  try {
    const reading = runRecipe(recipe.recipe, book, fileName);
    const isEmpty = !reading.list.products.length && !reading.unread.length;
    return isEmpty ? "No leyó ningún producto." : { recipe, reading };
  } catch (error) {
    if (error instanceof RecipeError) return error.message;
    throw error;
  }
};

const isRead = (read: Read | string): read is Read => typeof read !== "string";

const secondOf = ({ book, fileName }: SheetJob, { second, formatId }: JobRecipe): SecondList | null => {
  if (!second) {
    const reader = readerList(book, fileName);
    return reader?.formatId === formatId ? { by: "reader", list: reader.list } : null;
  }
  const read = listWith(second, book, fileName);
  return read && { by: "recipe", list: read };
};

function listWith(recipe: Recipe, book: SheetBook, fileName: string): ParsedList | null {
  try {
    const { list, unread } = runRecipe(recipe, book, fileName);
    // What the second one can not read is not in it: a difference.
    return list.products.length || unread.length ? list : null;
  } catch (error) {
    if (error instanceof RecipeError) return null;
    throw error;
  }
}

// Told to the AI that writes the recipe.
const mostLeft = 50;

const data: ProductDatum[] = ["code", "name", "brand", "presentation", "pack", "vat", "note"];

// The cells of the sheet each product came from, as they are seen.
const shownCells = (seen: SeenBook, products: Product[]): ShownCellAt[] =>
  products.flatMap(({ place, sheet: tab }) => {
    if (!place) return [];
    const own = [...data, "offer" as const].flatMap((datum) => [
      ...(place.columns[datum] ?? []).map((column) => ({ tab, row: place.row, column })),
      ...(place.far[datum] ?? []),
    ]);
    const cells = [...own, ...(place.price?.cells ?? []), ...(place.offer?.cells ?? [])];
    return cells.flatMap((cell) => {
      const text = seen.textAt(cell);
      return text === null ? [] : [{ ...cell, text, marks: [...seen.marksOf(cell)] }];
    });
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
  const [seen, second] = [seenBook(tabs), secondOf(job, recipe)];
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

const choose = (job: SheetJob): Read | Extract<SheetOutcome, { kind: "none" | "two" }> => {
  const fitting = job.isDraft
    ? job.recipes
    : job.recipes.filter(({ recipe }) => isOfFormat(recipe, job.book));
  const tried = fitting.map((recipe) => tryRecipe(job, recipe));
  const reads = tried.filter(isRead);
  const reader = readerList(job.book, job.fileName)?.formatId ?? null;
  const fault = tried.find((one) => typeof one === "string") ?? null;
  const [only, another] = reads;
  if (!only) return { kind: "none", reader, fault };
  if (!another) return only;
  const theirs = reads.filter((read) => hasItsProducts(job, read));
  const [own] = theirs;
  if (own && theirs.length === 1) return own;
  return { kind: "two", formatIds: reads.map(({ recipe }) => recipe.formatId) };
};

const outcomeOf = (job: SheetJob): SheetOutcome => {
  const { tabs } = job;
  if (!tabs) return { kind: "hidden" };
  const byOldReader = job.isByReader ? settleByReader(job, tabs) : null;
  if (byOldReader) return byOldReader;
  const chosen = choose(job);
  return "kind" in chosen ? chosen : settleRead(job, tabs, chosen);
};

export const sheetJob = (job: SheetJob): SheetJobAnswer => ({
  ...outcomeOf(job),
  sizes: job.book.map(({ name, rows }) => ({ name, rows: rows.length })),
});

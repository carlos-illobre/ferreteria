// ADR-0067 §8: for whoever looks after the application: the guide of the recipes tried with a real model over a real sheet, with a key given
// for this once. It imports nothing and touches no database of the shop: it says what each of the two recipes reads, what they
// do not agree on and what it cost (tools/tryRecipe.mjs).
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { SheetFileKind } from "@backend/app/sheetApart";
import { businessDay } from "@backend/app/businessDay";
import { aiAdapters } from "@backend/reading/aiAdapters";
import type { WriterInUse } from "@backend/reading/writerInUse";
import { aiCostUsdE6, mostRecipeTokens } from "@shared/reading/aiPrice";
import { recipeModels, type RecipeModelId } from "@shared/reading/recipeModels";
import type { ReadSheet } from "../apart/jobTypes";
import { readApart, sampleApart } from "../apart/readApart";
import { writeRecipe, type WrittenRecipe } from "./writeRecipe";

export interface Trial {
  bytes: Uint8Array;
  kind: SheetFileKind;
  fileName: string;
  key: string;
  model: RecipeModelId;
}

export interface TrialResult {
  recipes: WrittenRecipe[];
  // What the two of them make of the whole sheet; null: one of them could not be written.
  productCount: number | null;
  differenceCount: number | null;
  costUsd: number;
}

const writerOf = ({ key, model }: Trial, now: Date): WriterInUse => {
  const { provider, thinking } = recipeModels[model];
  const today = businessDay(now);
  return {
    model,
    mostUsdE6: aiCostUsdE6({ model, today }, mostRecipeTokens),
    answer: aiAdapters[provider].answering({ key, model, thinking, today }),
  };
};

const compared = async (
  { bytes, kind, fileName }: Trial,
  recipes: WrittenRecipe[],
): Promise<ReadSheet | null> => {
  const [recipe, second] = recipes.flatMap((one) => (one.kind === "written" ? [one.recipe] : []));
  if (!recipe || !second) return null;
  const draft = { id: null, formatId: "trial", recipe, second, rulings: [] };
  const answer = await readApart(bytes, kind, {
    ...{
      fileName,
      recipes: [draft],
      inForce: {},
      rulings: [],
      isByReader: false,
      isDraft: true,
      other: null,
    },
  });
  return answer.kind === "read" ? answer.sheet : null;
};

export const tryRecipe = async (trial: Trial): Promise<TrialResult> => {
  // The cost is kept as always, in a database of this trial only.
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  const run = { db, filesDir: "", clock: () => new Date() };
  const sample = await sampleApart(trial.bytes, trial.kind, trial.fileName);
  const writer = writerOf(trial, run.clock());
  const write = (): Promise<WrittenRecipe> =>
    writeRecipe(run, writer, { ...trial, sample, told: [], fault: null });
  const recipes = [await write(), await write()];
  const read = await compared(trial, recipes);
  const spent = await db.selectFrom("ai_reading").select("cost_usd_e6").execute();
  await db.destroy();
  return {
    recipes,
    productCount: read && read.products.length,
    differenceCount: read && read.differenceCount,
    costUsd: spent.reduce((sum, { cost_usd_e6 }) => sum + cost_usd_e6, 0) / 1_000_000,
  };
};

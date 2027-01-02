// RF-LP-02 ADR-0067 §3: the recipes in the database: the one in use of each format with its second reading and what people said of it,
// and the ones that come with the application, which enter at start for the formats that have none. Every version is kept.
import type { Kysely, Transaction } from "kysely";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import type { JobRecipe } from "./apart/jobTypes";
import { checkRecipe } from "./recipe/checkRecipe";
import type { Recipe } from "./recipe/recipeTypes";
import { isRemembered, type Ruling } from "./settle/causeTypes";
import type { ShippedRecipe } from "./shippedRecipes";

export interface StoredRecipe extends JobRecipe {
  id: string;
}

// What a person told whoever writes the recipe, kept for the next time it is written.
export interface Telling {
  asked: string;
  answered: string;
  userId: string | null;
  at: string;
}

export interface NewRecipe extends Pick<JobRecipe, "formatId" | "recipe" | "second" | "rulings"> {
  told: Telling[];
  // The AI that made it; null: it came with the application.
  model: string | null;
}

// One this version can not read (written by a newer one, and the application went back) reads nothing: its sheets wait.
const recipeOf = (text: string): Recipe | null => {
  try {
    return checkRecipe(JSON.parse(text));
  } catch {
    return null;
  }
};

export const currentRecipes = async (db: Kysely<Database>): Promise<StoredRecipe[]> => {
  const rows = await db
    .selectFrom("list_recipe")
    .select(["id", "format_id", "recipe", "second", "rulings"])
    .where("state", "=", "current")
    .orderBy("format_id")
    .execute();
  return rows.flatMap((row) => {
    const recipe = recipeOf(row.recipe);
    const second = row.second === null ? null : recipeOf(row.second);
    const rulings = (JSON.parse(row.rulings) as Ruling[]).filter(isRemembered);
    return recipe ? [{ id: row.id, formatId: row.format_id, recipe, second, rulings }] : [];
  });
};

// The next version of its format, in use from now on.
export const saveRecipe = async (db: Kysely<Database>, made: NewRecipe, now: Date): Promise<string> => {
  const last = await db
    .selectFrom("list_recipe")
    .select((eb) => eb.fn.max("version").as("version"))
    .where("format_id", "=", made.formatId)
    .executeTakeFirst();
  await db
    .updateTable("list_recipe")
    .set({ state: "previous" })
    .where("format_id", "=", made.formatId)
    .execute();
  const id = newId(now);
  await db
    .insertInto("list_recipe")
    .values({
      ...{ id, format_id: made.formatId, version: Number(last?.version ?? 0) + 1, state: "current" },
      recipe: JSON.stringify(made.recipe),
      second: made.second && JSON.stringify(made.second),
      rulings: JSON.stringify(made.rulings),
      told: JSON.stringify(made.told),
      ...{ model: made.model, created_at: now.toISOString() },
    })
    .execute();
  return id;
};

export const rememberShipped = async (
  db: Kysely<Database>,
  shipped: ShippedRecipe[],
  now: Date,
): Promise<void> => {
  const rows = await db.selectFrom("list_recipe").select("format_id").distinct().execute();
  const known = new Set(rows.map(({ format_id }) => format_id));
  for (const { second = null, ...one } of shipped.filter(({ formatId }) => !known.has(formatId)))
    await saveRecipe(db, { ...one, second, told: [], model: null }, now);
};

// RF-LP-21: what a person said that goes on being true the next month is kept with the recipe.
export const rememberRulings = async (
  trx: Transaction<Database>,
  recipeId: string,
  rulings: Ruling[],
): Promise<void> => {
  const lasting = rulings.filter(isRemembered);
  if (!lasting.length) return;
  const { rulings: known } = await trx
    .selectFrom("list_recipe")
    .select("rulings")
    .where("id", "=", recipeId)
    .executeTakeFirstOrThrow();
  await trx
    .updateTable("list_recipe")
    .set({ rulings: JSON.stringify([...(JSON.parse(known) as Ruling[]), ...lasting]) })
    .where("id", "=", recipeId)
    .execute();
};

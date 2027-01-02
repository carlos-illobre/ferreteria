// RF-LP-02 ADR-0067 §3: the recipes in the database: the one in use of each format, and the ones that come with the application,
// which enter at start for the formats that have none.
import type { Kysely, Transaction } from "kysely";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { checkRecipe } from "./recipe/checkRecipe";
import type { Recipe } from "./recipe/recipeTypes";
import { columnKey } from "./recipe/tableColumns";
import type { ShippedRecipe } from "./shippedRecipes";

export interface StoredRecipe {
  id: string;
  formatId: string;
  recipe: Recipe;
  columns: string[];
}

// What a person said about a format, for who makes its next recipe.
export interface RecipeAnswer {
  kind: "columnsNotUsed";
  columns: string[];
  userId: string | null;
  at: string;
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
    .select(["id", "format_id", "recipe", "columns"])
    .where("state", "=", "current")
    .orderBy("format_id")
    .execute();
  return rows.flatMap((row) => {
    const recipe = recipeOf(row.recipe);
    const columns = JSON.parse(row.columns) as string[];
    return recipe ? [{ id: row.id, formatId: row.format_id, recipe, columns }] : [];
  });
};

export const rememberShipped = async (
  db: Kysely<Database>,
  shipped: ShippedRecipe[],
  now: Date,
): Promise<void> => {
  const rows = await db.selectFrom("list_recipe").select("format_id").distinct().execute();
  const known = new Set(rows.map(({ format_id }) => format_id));
  for (const { formatId, recipe, columns } of shipped.filter((one) => !known.has(one.formatId)))
    await db
      .insertInto("list_recipe")
      .values({
        id: newId(now),
        format_id: formatId,
        version: 1,
        state: "current",
        recipe: JSON.stringify(recipe),
        columns: JSON.stringify(columns),
        answers: "[]",
        test_result: null,
        model: null,
        created_at: now.toISOString(),
      })
      .execute();
};

// ADR-0067 §5: the new columns a person said to go on without are known from now on, and the answer stays.
export const knowColumns = async (
  trx: Transaction<Database>,
  recipeId: string,
  { columns: found, userId, now }: { columns: string[]; userId: string | null; now: Date },
): Promise<void> => {
  const row = await trx
    .selectFrom("list_recipe")
    .select(["columns", "answers"])
    .where("id", "=", recipeId)
    .executeTakeFirstOrThrow();
  const known = JSON.parse(row.columns) as string[];
  const keys = known.map(columnKey);
  const columns = found.filter((title) => !keys.includes(columnKey(title)));
  if (!columns.length) return;
  const answer: RecipeAnswer = { kind: "columnsNotUsed", columns, userId, at: now.toISOString() };
  await trx
    .updateTable("list_recipe")
    .set({
      columns: JSON.stringify([...known, ...columns]),
      answers: JSON.stringify([...(JSON.parse(row.answers) as RecipeAnswer[]), answer]),
    })
    .where("id", "=", recipeId)
    .execute();
};

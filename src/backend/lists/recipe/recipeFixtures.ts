// Tests only: a small recipe over made-up rows («Código», «Detalle», «Precio») to try each piece of the language.
import type { SheetCell } from "@backend/app/readBook";
import { checkRecipe } from "./checkRecipe";
import type { Recipe, RecipeBlock, RecipeFields } from "./recipeTypes";
import { runRecipe, type RecipeReading } from "./runRecipe";

export type Rows = SheetCell[][];
export const head = ["Código", "Detalle", "Precio"];

type BlockPart = Partial<Omit<RecipeBlock, "fields">> & { fields?: Partial<RecipeFields> };

export const recipeWith = ({ fields, ...block }: BlockPart = {}, more: Partial<Recipe> = {}): Recipe => ({
  version: 1,
  supplier: "Ejemplo",
  isWithVat: null,
  blocks: [
    {
      header: { titles: ["Código", "Detalle"] },
      ...block,
      fields: { code: "Código", name: "Detalle", price: "Precio", ...fields },
    },
  ],
  ...more,
});

// Each group of rows is a sheet: H1, H2…
export const run = (recipe: Recipe, ...sheets: Rows[]): RecipeReading =>
  runRecipe(
    checkRecipe(recipe),
    sheets.map((rows, at) => ({ name: `H${at + 1}`, rows })),
    "lista_ejemplo.xlsx",
  );

type Product = RecipeReading["list"]["products"][number];

// The first product of a sheet.
export const first = (recipe: Recipe, ...sheets: Rows[]): Product =>
  run(recipe, ...sheets).list.products[0] as Product;

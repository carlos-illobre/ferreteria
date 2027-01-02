// CU-05 RF-LP-03 RF-LP-11 ADR-0067 §3: the recipe of each supplier reads its sample exactly as its old reader
// does. 3GE's recipe is only here: the application ships without it, for the owner to try the whole path.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readBook, type SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "../parserContract";
import { erpa } from "../parsers/erpa";
import { ixnova } from "../parsers/ixnova";
import { parser3ge } from "../parsers/parser3ge";
import { checkRecipe } from "../recipe/checkRecipe";
import type { Recipe } from "../recipe/recipeTypes";
import { runRecipe } from "../recipe/runRecipe";
import { shippedRecipes } from "../shippedRecipes";
import { erpaRecipe } from "./erpaRecipe";
import { ixnovaRecipe } from "./ixnovaRecipe";
import { threeGeRecipe } from "./threeGeRecipeFixture";

const samples: { recipe: Recipe; parser: ParserContract; file: string; count: number }[] = [
  { recipe: erpaRecipe.recipe, parser: erpa, file: "Lista ERPA.xlsx", count: 98 },
  { recipe: ixnovaRecipe.recipe, parser: ixnova, file: "lista_precios_ixnova_14-8-2026.xlsx", count: 38 },
  { recipe: threeGeRecipe, parser: parser3ge, file: "Lista 3GE 26-08-26.xlsx", count: 41 },
];

const sampleBook = (file: string): Promise<SheetBook> =>
  readBook(readFileSync(`docs/analisis/muestras/${file}`), "xlsx");

// Each file is read in a process of its own (sheetApart): slower than the default 5 s under a loaded machine.
describe.each(samples)(
  "the recipe of $recipe.supplier",
  { timeout: 20_000 },
  ({ recipe, parser, file, count }) => {
    it("RF-LP-11: reads the same as its parser, product by product", async () => {
      const book = await sampleBook(file);
      const { list, unread } = runRecipe(checkRecipe(recipe), book, file);
      expect(list).toEqual(parser.parse(book, file));
      expect(list.products).toHaveLength(count);
      expect(unread).toEqual([]);
    });
  },
);

it("ADR-0067 §3: ships ERPA's and IXNOVA's; 3GE's format has none until someone makes it", () => {
  expect(shippedRecipes.map(({ formatId }) => formatId)).toEqual(["erpa", "ixnova"]);
});

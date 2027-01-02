// RF-LP-02 ADR-0067 §3: the recipes in the database: the ones that come with the application enter once, and never over another.
import { expect, it, vi } from "vitest";
import { testApp } from "@backend/app/testApp";
import { readList } from "./readList";
import { readWithRecipe } from "./readWithRecipe";
import { currentRecipes, rememberShipped } from "./recipeStore";
import type { Source } from "./recipe/recipeTypes";
import * as engine from "./recipe/runRecipe";
import { testRecipe } from "./testLists";

const now = new Date("2026-12-16T15:00:00.000Z");

it("ADR-0067 §3: a format that has a recipe keeps its own", async () => {
  const { db } = await testApp();
  await rememberShipped(db, [testRecipe("a", "Uno")], now);
  await rememberShipped(db, [testRecipe("a", "Otro"), testRecipe("b", "Dos")], now);
  expect((await currentRecipes(db)).map(({ formatId, recipe }) => [formatId, recipe.supplier])).toEqual([
    ["a", "Uno"],
    ["b", "Dos"],
  ]);
});

it("ADR-0067 §3: one of a newer version of the application, and one no longer used, read nothing", async () => {
  const { db } = await testApp();
  await rememberShipped(db, [testRecipe("a", "Uno"), testRecipe("b", "Dos"), testRecipe("c", "Tres")], now);
  await db.updateTable("list_recipe").set({ recipe: '{"version":2}' }).where("format_id", "=", "a").execute();
  await db.updateTable("list_recipe").set({ state: "previous" }).where("format_id", "=", "b").execute();
  expect((await currentRecipes(db)).map(({ formatId }) => formatId)).toEqual(["c"]);
});

it("RF-LP-20: a recipe that does not fit the sheet, or reads no product, reads nothing; any other failure is told", () => {
  const { recipe } = testRecipe("a", "Uno");
  const read = (rows: (string | number)[][]) => readWithRecipe(recipe, [{ name: "H", rows }], "x.csv");
  expect(read([["otra"]])).toBeNull();
  expect(read([["a"]])).toBeNull();
  vi.spyOn(engine, "runRecipe").mockImplementationOnce(() => {
    throw new TypeError("broken");
  });
  expect(() => read([["a"]])).toThrow("broken");
});

it("RF-LP-11: the codes stay as written in the columns the recipes name, one title or several", async () => {
  const { recipe, ...one } = testRecipe("a", "Uno");
  const recipeOf = (code: Source) => {
    const blocks = recipe.blocks.map((block) => ({ ...block, fields: { ...block.fields, code } }));
    return { ...one, id: "r", recipe: { ...recipe, blocks } };
  };
  const bytes = new TextEncoder().encode("Interno;Otro;Nada\n1.10;1.10;1.10");
  const codes: Source[] = [
    "Interno",
    { column: { title: ["Otro"] } },
    { column: { title: { endsWith: "a" } } },
    { constant: 1 },
  ];
  const [sheet] = await readList(bytes, "csv", codes.map(recipeOf));
  expect(sheet?.rows[1]).toEqual(["1.10", "1.10", 1.1]);
});

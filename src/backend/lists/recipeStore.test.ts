// RF-LP-02 ADR-0067 §3: the recipes in the database: the ones that come with the application enter once, and never over another.
import { expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import { codeTitlesOf } from "./apart/codeTitles";
import { currentRecipes, rememberRulings, rememberShipped, saveRecipe } from "./recipeStore";
import type { Source } from "./recipe/recipeTypes";
import { notNeeded } from "./settle/notNeeded";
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

it("RF-LP-11: the codes stay as written in the columns the recipes name, one title or several", () => {
  const { recipe } = testRecipe("a", "Uno");
  const recipeOf = (code: Source) => {
    const blocks = recipe.blocks.map((block) => ({ ...block, fields: { ...block.fields, code } }));
    return { recipe: { ...recipe, blocks }, second: null };
  };
  const codes: Source[] = [
    "Interno",
    { column: { title: ["Otro"] } },
    { column: { title: { endsWith: "a" } } },
    { constant: 1 },
  ];
  expect(codeTitlesOf(codes.map(recipeOf)).slice(0, 2)).toEqual(["Interno", "Otro"]);
  expect(codeTitlesOf([{ recipe, second: recipeOf("Segundo").recipe }])).toContain("Segundo");
});

it("ADR-0067 §3: written again it is another version, and what people said lasts only if it goes on being true", async () => {
  const { db } = await testApp();
  const made = { ...testRecipe("a", "Uno"), second: null, told: [], model: "invented" };
  const first = await saveRecipe(db, made, now);
  const second = await saveRecipe(db, made, now);
  const rows = await db
    .selectFrom("list_recipe")
    .select(["id", "version", "state"])
    .orderBy("version")
    .execute();
  expect(rows).toEqual([
    { id: first, version: 1, state: "previous" },
    { id: second, version: 2, state: "current" },
  ]);
  const jump = { ...notNeeded("columns", ["Stock"]), kind: "jump", choice: { kind: "first" } } as const;
  await db.transaction().execute((trx) => rememberRulings(trx, second, [jump]));
  expect((await currentRecipes(db))[0]?.rulings).toEqual([]);
  await db.transaction().execute((trx) => rememberRulings(trx, second, [notNeeded("columns", ["Stock"])]));
  expect((await currentRecipes(db))[0]?.rulings).toMatchObject([{ titles: ["Stock"] }]);
});

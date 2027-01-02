// RF-LP-02 RF-LP-03 ADR-0067 §4: two suppliers that write the same titles: the sheet is the one's whose products it has.
import { expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import { importList } from "./importList";
import { readWithRecipe } from "./readWithRecipe";
import { currentRecipes, rememberShipped } from "./recipeStore";
import { recognizeSheet, type Recognized } from "./recognizeSheet";
import { sheetOf, testRecipe, type TestRow } from "./testLists";

const now = new Date("2026-12-16T15:00:00.000Z");
const bookOf = (rows: TestRow[]) => [{ name: "Lista", rows: sheetOf("igual", rows) }];
const mine: TestRow[] = [["M1", "Mecha", 10]];
const theirs: TestRow[] = [["T1", "Tarugo", 10]];

it("RF-LP-03: by its products in force; when they say nothing, two fit", async () => {
  const { db, filesDir } = await testApp();
  const shipped = ["Uno", "Otro"].map((supplier) => ({
    ...testRecipe("igual", supplier),
    formatId: supplier,
  }));
  await rememberShipped(db, [...shipped, testRecipe("distinta", "Distinta")], now);
  const recipes = await currentRecipes(db);
  const ask = (rows: TestRow[]): Promise<Recognized> =>
    recognizeSheet(db, recipes, { book: bookOf(rows), fileName: "x.csv" });
  expect(await ask(mine)).toEqual({ kind: "two", formatIds: ["Otro", "Uno"] });
  for (const [supplier, rows] of [
    ["Uno", mine],
    ["Otro", theirs],
  ] as const) {
    const recipe = recipes.find(({ formatId }) => formatId === supplier) as (typeof recipes)[number];
    const list = readWithRecipe(recipe.recipe, bookOf(rows), "x.csv");
    if (!list) throw new Error("Not read.");
    await importList({
      ...{
        db,
        filesDir,
        userId: null,
        now,
        list,
        parserId: supplier,
        recipeId: recipe.id,
        newColumns: [],
        control: null,
      },
      sheet: {
        pendingId: null,
        fileHash: supplier.padEnd(64, "0"),
        fileKind: "csv",
        fileName: "x.csv",
        uploadedAt: "",
      },
      vat: { isWithVat: false, source: "sheet" },
    });
  }
  expect(await ask(mine)).toMatchObject({ kind: "one", recipe: { formatId: "Uno" } });
  expect(await ask(theirs)).toMatchObject({ kind: "one", recipe: { formatId: "Otro" } });
  expect(await ask([["Z9", "Zinc", 1]])).toMatchObject({ kind: "two" });
  // Without a product that can be read, it is nobody's.
  expect(await ask([])).toMatchObject({ kind: "two" });
});

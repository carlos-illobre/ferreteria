// ADR-0067 §1, RNF-30: a recipe is data an AI wrote: what is no part of the language does not go through, and says what to correct.
import { describe, expect, it } from "vitest";
import { checkRecipe } from "./checkRecipe";
import { recipeWith } from "./recipeFixtures";

const withFields = (fields: object): unknown => {
  const recipe = recipeWith();
  return { ...recipe, blocks: [{ ...recipe.blocks[0], fields: { ...recipe.blocks[0]?.fields, ...fields } }] };
};

describe("checkRecipe (ADR-0067 §1)", () => {
  it("takes a good one as it is", () => {
    expect(checkRecipe(recipeWith())).toEqual(recipeWith());
  });

  it.each([
    ["no recipe", null, /receta: Invalid type/],
    ["a key that does not exist", withFields({ brnd: "Marca" }), /blocks\.0\.fields\.brnd/],
    [
      "a key that does not exist, inside a datum",
      withFields({ brand: { column: "A", colour: "x" } }),
      /blocks\.0\.fields\.brand\.colour/,
    ],
    ["two origins", withFields({ brand: { column: "A", constant: "x" } }), /Una fuente lleva una sola/],
    ["a column without a title", withFields({ brand: { column: { nth: 2 } } }), /Una columna lleva una sola/],
    ["a pattern badly written", withFields({ brand: { column: "A", extract: "{x:numero}" } }), /no existe/],
    [
      "a gap that is not in the pattern",
      withFields({ brand: { column: "A", extract: "{a:word}", take: "b" } }),
      /«take»/,
    ],
    [
      "a template without one of its data",
      withFields({ brand: { template: { text: "{a}", with: { b: "B" } } } }),
      /«with»/,
    ],
    [
      "a group nobody defines",
      withFields({ brand: { group: "marca" } }),
      /ningún «groups\[\]\.set» define «marca»/,
    ],
    [
      "a table that does not exist",
      withFields({ brand: { lookup: "x", value: "y" } }),
      /no existe «y» en lookups\.x/,
    ],
    ["a condition of nothing", { ...recipeWith({ ignore: [{ value: "A" }] }) }, /le falta «is»/],
    ["an empty list of names", { ...recipeWith({}, { lookups: {} }) }, /Está vacío/],
  ])("RNF-30: refuses %s", (_, recipe, message) => {
    expect(() => checkRecipe(recipe)).toThrow(message);
  });

  it("ADR-0067 §1: a table that is consulted consults no other", () => {
    const table = { header: { titles: ["A"] }, key: "A", values: { v: { lookup: "one", value: "v" } } };
    expect(() => checkRecipe(recipeWith({}, { lookups: { one: table } }))).toThrow(/lookups\.one: no existe/);
  });

  it("ADR-0067 §1: a name of the recipe's own is never taken for a key of the language", () => {
    const groups = [{ when: { onlyFilled: ["Código"] }, set: { group: "Código", lookup: "Código" } }];
    const recipe = recipeWith({ groups, fields: { brand: { group: "group" } } });
    expect(checkRecipe(recipe)).toEqual(recipe);
  });

  it("RNF-30: a recipe of thousands of levels, or of too many names, is refused without going over it", () => {
    let deep: object = { row: "x" };
    for (let at = 0; at < 20_000; at += 1) deep = { not: deep };
    expect(() => checkRecipe(recipeWith({ ignore: [deep] }))).toThrow(/demasiados niveles/);
    const set = Object.fromEntries(Array.from({ length: 31 }, (_, at) => [`g${at}`, "Código"]));
    expect(() => checkRecipe(recipeWith({ groups: [{ when: { row: "x" }, set }] }))).toThrow(/Pasa de 30/);
  });
});

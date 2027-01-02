// RF-LP-02 RNF-30 ADR-0067 §8: what the AI that writes recipes answers is checked whole before it is used; and the guide it gets reads its own
// example.
import { describe, expect, it } from "vitest";
import { runRecipe } from "../recipe/runRecipe";
import { exampleRecipe, exampleSheet, recipeGuide } from "./recipeGuide";
import { tabNames } from "./tabNames";
import { readAnswer, type ReadAnswer } from "./writerAnswer";

const readIt = (output: unknown): ReadAnswer => readAnswer(output, tabNames(["Lista"]));

const recipe = JSON.stringify(exampleRecipe);
const doubt = {
  pregunta: "¿Cuál?",
  porQue: "",
  hoja: "Lista",
  fila: 3,
  opciones: ["Una", "Otra", "Una", ""],
};

describe("the AI's answer (RNF-30)", () => {
  it("RF-LP-02: a recipe with its doubts, without the ones nobody can answer and three at most", () => {
    const preguntas = [doubt, { ...doubt, opciones: ["Una"] }, doubt, doubt, doubt];
    const answer = readIt({ receta: recipe, preguntas, noSePuede: null });
    expect(answer).toMatchObject({ kind: "recipe", recipe: exampleRecipe });
    expect(answer.kind === "recipe" && answer.doubts).toHaveLength(3);
    expect(answer.kind === "recipe" && answer.doubts[0]).toEqual({
      ...{ ask: "¿Cuál?", why: "", sheet: "Lista", row: 3, options: ["Una", "Otra"] },
    });
  });

  it("RNF-30: what is no recipe is told so, and never used", () => {
    const empty = { preguntas: [], noSePuede: null };
    expect(readIt({ ...empty, receta: "process.exit()" })).toEqual({
      kind: "wrong",
      fault: "«receta» no es un JSON.",
    });
    expect(readIt({ ...empty, receta: '{"version":1,"code":"x"}' })).toMatchObject({ kind: "wrong" });
    expect(readIt("hola")).toMatchObject({ kind: "wrong", fault: expect.stringContaining("esquema") });
    expect(readIt({ ...empty, receta: "", noSePuede: "Es una foto." })).toEqual({
      kind: "cannot",
      why: "Es una foto.",
    });
  });
});

it("ADR-0067 §8: the example of the guide is read by the engine as the guide says", () => {
  const { list, unread } = runRecipe(exampleRecipe, exampleSheet, "lista.xlsx");
  expect(list.products.length).toBeGreaterThan(0);
  expect(unread).toHaveLength(1);
  expect(recipeGuide).toContain(recipe);
});

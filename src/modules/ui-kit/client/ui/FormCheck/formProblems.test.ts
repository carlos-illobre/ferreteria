// RF-GE-14: how a form says what it lacks.
import { describe, expect, it } from "vitest";
import { besideButton, underBox, withOwn } from "./formProblems";

const missing = (...names: string[]) => names.map((name) => ({ id: name, name }));
const wrong = (name: string) => ({ id: name, name, wrong: "Revisalo." });

describe("next to the button", () => {
  it.each([
    [[], null],
    [missing("el CUIL"), "Falta el CUIL."],
    [missing("los básicos"), "Faltan los básicos."],
    [missing("el CUIL", "el legajo"), "Faltan el CUIL y el legajo."],
    [missing("el a", "el b", "el c", "el d"), "Faltan 4 datos."],
    [[wrong("la fecha")], "Revisá la fecha."],
    [[wrong("la fecha"), ...missing("el CUIL")], "Falta el CUIL y revisá la fecha."],
    [[...missing("el a", "el b"), wrong("la fecha")], "Faltan el a y el b, y revisá la fecha."],
    [[...missing("el CUIL"), { id: "x", name: "", line: "Esperá." }], "Esperá."],
  ])("RF-GE-14: %j: %s", (problems, text) => {
    expect(besideButton(problems)).toBe(text);
  });
});

it("RF-GE-14: under its box, what is wrong or that it is missing", () => {
  expect(missing("el CUIL", "las horas").map(underBox)).toEqual(["Falta el CUIL.", "Faltan las horas."]);
  expect(underBox(wrong("la fecha"))).toBe("Revisalo.");
});

it("RF-GE-14: what a box says of itself goes first, also of one the form does not know", () => {
  const own = new Map([
    ["la fecha", "No se entiende."],
    ["otra", "Tampoco."],
  ]);
  expect(withOwn(missing("el CUIL", "la fecha"), own)).toEqual([
    ...missing("el CUIL"),
    { id: "la fecha", name: "la fecha", wrong: "No se entiende." },
    { id: "otra", name: "lo marcado", wrong: "Tampoco." },
  ]);
});

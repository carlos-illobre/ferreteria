// RF-LP-21 ADR-0067 §8: any text of a sheet that is neither a title nor of a product may change what is paid: a new one is asked about once.
import { describe, expect, it } from "vitest";
import { inForceOfProducts, listOf, questionOf, readAsking, talk, type Cells } from "./askingFixtures";
import { isRemembered } from "./causeTypes";

const list = listOf(20);
const known: Cells = [
  ["Lista de precios 14/8/2026"],
  ...list.slice(0, 5),
  ["Herramientas", null, null],
  ...list.slice(5),
];
const first = readAsking(known);
const inForce = inForceOfProducts(first.products, { looseTexts: first.looseTexts });
const withNotes = (...notes: string[]): Cells => [...known, ...notes.map((note): Cells[number] => [note])];

describe("a loose text nobody saw before", () => {
  it("RF-LP-21: the ones of the list before ask nothing, with another day on them", () => {
    const later = known.map((row, at) => (at ? row : ["Lista de precios 15/9/2026"])) as Cells;
    expect(readAsking(later, { inForce }).state).toBe("sure");
  });

  it("RF-LP-21: the new ones are one question, with their texts, and those same texts are not asked again", () => {
    const sheet = withNotes("Artículos siguientes: caja cerrada", "Sujetos a confirmación");
    const { asks, rulings, sheet: done } = talk(sheet, { inForce }, ["No, o ya están"]);
    expect([asks.length, done.state]).toEqual([1, "sure"]);
    expect(questionOf(readAsking(sheet, { inForce })).hint).toBe(
      "«Artículos siguientes: caja cerrada», «Sujetos a confirmación»",
    );
    const kept = rulings.filter(isRemembered);
    expect(readAsking(sheet, { inForce }, kept).state).toBe("sure");
    expect(readAsking(withNotes("Otra cosa nueva"), { inForce }, kept).causeKinds).toEqual(["note"]);
  });

  it("RF-LP-21: the first list asks once about all of them; an older one, whose texts nobody kept, only about what looks like a term", () => {
    const asked = readAsking(known, { isNew: true }).causeKinds;
    expect(asked.filter((kind) => kind === "note")).toHaveLength(1);
    const old = inForceOfProducts(first.products);
    expect(readAsking(withNotes("Otra cosa nueva"), { inForce: old }).state).toBe("sure");
    expect(readAsking(withNotes("Precio por docena"), { inForce: old }).causeKinds).toEqual(["note"]);
  });
});

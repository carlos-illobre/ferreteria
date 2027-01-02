// RF-LP-20 RF-LP-21 ADR-0067 §5: the doubts over a whole sheet and against the list in force, and the questions a supplier's first list always asks.
import { describe, expect, it } from "vitest";
import {
  listOf,
  inForceOfProducts,
  readAsking,
  rulingFor,
  talk,
  type Asking,
  type Cells,
} from "./askingFixtures";
import { isRemembered } from "./causeTypes";

const rows = listOf(30);
const before = inForceOfProducts(readAsking(rows).products);
const asksOf = (sheet: Cells | Record<string, Cells>, asking: Asking = {}): string[] => {
  const { causeKinds, asked } = readAsking(sheet, { inForce: before, ...asking });
  return [...causeKinds, asked?.variants[0]?.question.ask ?? ""];
};

describe("what nobody read of a sheet (RF-LP-21)", () => {
  interface Left {
    what: string;
    sheet: Cells | Record<string, Cells>;
    kind: string;
    ask: string;
    // What leaves it out.
    no: string;
  }
  const leftOnes: Left[] = [
    {
      ...{
        what: "another sheet with prices",
        sheet: { Lista: rows, Otra: [["B1", "Taladro", 50]] },
        kind: "sheet",
      },
      ...{ ask: "¿Hace falta algo de la hoja «Otra»?", no: "No, lo que pagamos" },
    },
    {
      ...{ what: "another header", sheet: [...rows, ["Artículo", "Precio", "Marca"], ["B1", 50, "Taladro"]] },
      ...{
        kind: "titles",
        ask: "¿Lo que sigue a esta fila tiene las mismas columnas?",
        no: "Sí, las mismas",
      },
    },
    {
      ...{ what: "a row without its code", sheet: [...rows, [null, "Taladro", 50]], kind: "rows" },
      ...{ ask: "¿Estas filas son productos?", no: "títulos o notas" },
    },
    {
      ...{ what: "a new column", sheet: rows.map((row, at) => [...row, at ? 5 : "Neto"]), kind: "columns" },
      ...{ ask: "¿Alguna de estas columnas cambia lo que pagamos?", no: "No, ninguna" },
    },
    {
      ...{ what: "another currency", sheet: [...rows, ["Precios en dólares"]], kind: "currency" },
      ...{ ask: "¿Los precios de esta lista están en pesos?", no: "Sí, en pesos" },
    },
  ];

  it.each(leftOnes)("RF-LP-21: $what waits, and asks", ({ sheet, kind, ask, no }) => {
    const asked = asksOf(sheet);
    expect([asked[0], asked.at(-1)]).toEqual([kind, ask]);
    const { sheet: done, rulings } = talk(sheet, { inForce: before }, [no]);
    expect(done.causeKinds).not.toContain(kind);
    // It goes on being true the next month.
    expect(rulings.every(isRemembered)).toBe(true);
  });

  it("RF-LP-21: if it is needed, the recipe has to be written again", () => {
    const { sheet } = talk([...rows, [null, "Taladro", 50]], { inForce: before }, ["Sí, son productos"]);
    expect(sheet.state).toBe("redo");
  });

  it("RF-LP-21: more than ten causes, or no second reading: nobody is asked", () => {
    const sheets = Object.fromEntries(
      Array.from({ length: 11 }, (_, at) => [`Otra ${at}`, [["B1", "Taladro", 50]]]),
    );
    expect(readAsking({ Lista: rows, ...sheets }, { inForce: before }).state).toBe("notUnderstood");
  });
});

it("RF-LP-21: an answer for one sheet is no answer for another question", () => {
  const ruling = rulingFor(
    readAsking([...rows, ["Precios en dólares"]], { inForce: before }),
    "Sí, en pesos",
  );
  expect(readAsking([...rows, ["Ahora en euros"]], { inForce: before }, [ruling]).causeKinds).toEqual([
    "currency",
  ]);
});

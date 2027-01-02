// RF-LP-01 RF-LP-11, ADR-0067 §1: the engine over made-up sheets: headers, groups, notes, tables side by side and what is not read.
import { describe, expect, it } from "vitest";
import { first, head, recipeWith, run } from "./recipeFixtures";

const codes = (...given: Parameters<typeof run>): string[] =>
  run(...given).list.products.map(({ code }) => code);

describe("the header (ADR-0067 §1)", () => {
  it("RF-LP-01: after the notes, wherever it is, and repeated on each page", () => {
    const { list } = run(recipeWith(), [
      ["Nota"],
      head,
      ["1", "A", 10],
      [],
      ["DETALLE", "código", "Precio"],
      ["B", "2", 20],
    ]);
    // With its columns in another order too.
    expect(list.products.map(({ code, listPriceE4 }) => [code, listPriceE4])).toEqual([
      ["1", 100_000],
      ["2", 200_000],
    ]);
  });

  it("ADR-0067 §1: what it does not find, it says", () => {
    expect(() => run(recipeWith(), [["Codigo", "Otra"]])).toThrow(/No se encontró el encabezado.*«H1»/);
    expect(() => run(recipeWith({ sheets: { only: "Lista" } }), [head])).toThrow(/Ninguna hoja cumple/);
    expect(() => run(recipeWith({ fields: { price: "Neto" } }), [head, ["1", "A", 1]])).toThrow(
      /No hay columna "Neto" en el encabezado \(fila 1\)\. Títulos: «Código», «Detalle», «Precio»/,
    );
    expect(() =>
      run(recipeWith(), [
        [...head, "Precio"],
        ["1", "A", 1, 2],
      ]),
    ).toThrow(/Hay 2 columnas para/);
  });

  it("RF-LP-01: two rows of titles, a column by the one over it, its turn or its place", () => {
    const sheet = [
      ["Código", "Detalle", "Contado", null, "Lista", null],
      [null, null, "Unidad", "Bulto", "Unidad", "Bulto"],
      ["1", "A", 1, 2, 3, 4],
    ];
    const price = (column: object): number =>
      first(
        recipeWith({
          header: { titles: ["Código", "Unidad"], rows: 2 },
          fields: { price: { from: { column } } },
        }),
        sheet,
      ).listPriceE4 / 10_000;
    expect(price({ title: "Unidad", under: "Lista" })).toBe(3);
    expect(price({ title: ["Precio", "Bulto"], under: "Contado" })).toBe(2);
    expect(price({ title: "Bulto", nth: 2 })).toBe(4);
    expect(price({ place: 6 })).toBe(4);
    expect(() => price({ title: "Bulto", nth: 3 })).toThrow(/No hay columna/);
  });

  it("RF-LP-01: two different tables in a sheet do not mix", () => {
    const recipe = recipeWith();
    recipe.blocks.push({
      header: { titles: ["Art", "Nombre"] },
      fields: { code: "Art", name: "Nombre", price: "Neto" },
    });
    const sheet = [head, ["1", "A", 1], ["Art", "Nombre", "Neto"], ["2", "B", 2], head, ["3", "C", 3]];
    expect(codes(recipe, sheet)).toEqual(["1", "3", "2"]);
  });

  it("RF-LP-01: a table ends where the recipe says, until the next header", () => {
    const recipe = recipeWith({ stopAt: { row: { startsWith: "fin" } } });
    expect(
      codes(recipe, [head, ["1", "A", 1], ["Fin de la lista"], ["9", "X", 1], head, ["2", "B", 1]]),
    ).toEqual(["1", "2"]);
  });

  it("RF-LP-01: only some sheets, or all but some", () => {
    const sheets = [
      [head, ["1", "A", 1]],
      [head, ["2", "B", 1]],
    ];
    expect(codes(recipeWith({ sheets: { only: { endsWith: "2" } } }), ...sheets)).toEqual(["2"]);
    expect(codes(recipeWith({ sheets: { except: "h2" } }), ...sheets)).toEqual(["1"]);
  });
});

it("RF-LP-12: a note says it once for every row, in each sheet its own", () => {
  const currency = { rates: { USD: { find: { pattern: "dólar {x:number}" } } } };
  const sheet = (rate: number) => [[`Dólar ${rate}`], head, ["1", "A", "US$ 1"], ["2", "B", "US$ 2"]];
  const { products } = run(recipeWith({ fields: { currency } }), sheet(1000), sheet(2000)).list;
  expect(products.map(({ listPriceE4 }) => listPriceE4 / 10_000)).toEqual([1000, 2000, 2000, 4000]);
});

describe("whether the prices include VAT (RF-LP-05, RF-LP-06)", () => {
  const isWithVat = {
    rules: [
      { pattern: "sin iva", value: false },
      { pattern: "iva incluido", value: true },
    ],
  };
  const vat = (...sheets: Parameters<typeof first>[1][]) =>
    run(recipeWith({}, { isWithVat }), ...sheets).list.isWithVat;

  it("RF-LP-05: as the sheet says, or nobody knows", () => {
    expect(vat([["Precios con IVA incluido"], head, ["1", "A", 1]])).toBe(true);
    expect(vat([head, ["1", "A", 1]], [[3, "Precios SIN IVA"]])).toBe(false);
    expect(vat([head, ["1", "A", 1]])).toBeNull();
  });

  it("RF-LP-06: known beforehand, said by the file's name, or otherwise", () => {
    const sheet = [head, ["1", "A", 1]];
    expect(run(recipeWith({}, { isWithVat: true }), sheet).list.isWithVat).toBe(true);
    const byName = { rules: [{ pattern: "lista ejemplo", value: true }] };
    expect(run(recipeWith({}, { isWithVat: byName }), sheet).list.isWithVat).toBe(true);
    expect(run(recipeWith({}, { isWithVat: { ...isWithVat, otherwise: false } }), sheet).list.isWithVat).toBe(
      false,
    );
  });
});

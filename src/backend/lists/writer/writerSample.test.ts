// RNF-22 ADR-0067 §8: what goes to the AI that writes the recipes: the sheet's rows with their products and prices, and no contact of anybody.
import { expect, it } from "vitest";
import type { SheetBook } from "@backend/app/readBook";
import { writerSample } from "./writerSample";

const products = (count: number): (string | number)[][] =>
  Array.from({ length: count }, (_, at) => [`A${at}`, `Tornillo ${at} mm`, 100 + at]);

it("RNF-22: emails, phones, webs, CUIT, addresses and names over the table are changed; products and prices are not", () => {
  const book: SheetBook = [
    {
      name: "Lista",
      rows: [
        ["Distribuidora Pérez e Hijos"],
        ["Tel: 11 4567-8901", "ventas@perez-hijos.com.ar"],
        ["CUIT 30-71234567-9", "www.perez-hijos.com.ar"],
        ["Atiende: Mariela Gómez", "Av. San Martín 1234, Lanús"],
        ["Los precios no incluyen IVA"],
        ["Código", "Detalle", "Precio"],
        ...products(5),
        ["Consultas: 11 4567-8901"],
      ],
    },
  ];
  const { text: sample } = writerSample(book, "Lista Pérez ventas@perez-hijos.com.ar.xlsx");
  for (const secret of [
    "4567-8901",
    "@perez",
    "71234567",
    "www.perez",
    "Mariela",
    "Gómez",
    "San Martín 1234",
  ])
    expect(sample).not.toContain(secret);
  expect(sample).toContain('6 ["Código","Detalle","Precio"]');
  expect(sample).toContain('7 ["A0","Tornillo 0 mm",100]');
  expect(sample).toContain("IVA");
});

it("RNF-30 RNF-23: of a long list, some rows of each shape, with their number in the file; and never more than its limit", () => {
  const rows = [
    ["Código", "Detalle", "Precio"],
    ...products(5000),
    [null, "Herramientas", null],
    ["Z1", null, 5],
  ];
  const { text: sample } = writerSample(
    [{ name: "Lista", rows, start: { row: 2, column: 0 } }],
    "lista.xlsx",
  );
  const lines = sample.split("\n").filter((line) => /^\d/.test(line));
  expect(lines.length).toBeLessThan(120);
  expect(lines[0]).toBe('3 ["Código","Detalle","Precio"]');
  expect(sample).toContain('[null,"Herramientas",null]');
  const wide = Array.from({ length: 200 }, () =>
    Array.from({ length: 200 }, (_, at) => `texto ${at} ${"x".repeat(180)}`),
  );
  expect(writerSample([{ name: "Lista", rows: wide }], "lista.xlsx").text.length).toBeLessThan(151_000);
});

it("RNF-22: a sheet without titles has its first price as the start of its table", () => {
  const { text: sample } = writerSample(
    [
      { name: "H", rows: [["Juan Carlos"], ["A1", 5, 7]] },
      { name: "Vacía", rows: [] },
    ],
    "l.csv",
  );
  expect(sample).not.toContain("Juan");
  expect(sample).toContain('2 ["A1",5,7]');
  expect(sample).not.toContain("Vacía");
});

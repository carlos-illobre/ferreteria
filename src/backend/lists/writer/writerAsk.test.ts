// RNF-22 ADR-0067 §9: what leaves for the AI, whatever part of the prompt it goes in: the contact of nobody, wherever the supplier wrote it.
import { describe, expect, it } from "vitest";
import type { SheetBook, SheetCell } from "@backend/app/readBook";
import { recipeWith } from "../recipe/recipeFixtures";
import { plainFileName, tabNames } from "./tabNames";
import { writerAsk, type WriterTells } from "./writerAsk";
import { writerSample } from "./writerSample";

const secrets = [
  "Mariela",
  "Quintana",
  "Ostrovsky",
  "Benavídez",
  "4567-8901",
  "45678901",
  "71234567",
  "28456789",
  "gmail",
  "Belgrano",
];
const contacts: SheetCell[][] = [
  ["Mariela Quintana"],
  ["Mariela Quintana", 27284567894],
  ["Ostrovsky", "20-28456789-3"],
  ["Tel", 1145678901],
  [1145678901, 5],
  ["Av. Belgrano 1234", null, "mariela@gmail.com"],
];
const book: SheetBook = [
  {
    name: "Mariela Quintana",
    rows: [
      ...contacts,
      ["Código", "Detalle", "Precio", "Vendedor"],
      ...Array.from({ length: 20 }, (_, at) => [`A${at}`, `Tornillo ${at} mm`, 100 + at, "Rosa Benavídez"]),
      ...contacts,
      ["Precios sin IVA"],
    ],
  },
  {
    name: "Lista 2",
    rows: [
      ["Código", "Detalle", "Precio"],
      ["B1", "Martillo", 1250000.5],
    ],
  },
  { name: "Vacía de Ostrovsky", rows: [] },
];

const ask = (more: Partial<WriterTells>): string =>
  writerAsk({
    ...{ sample: writerSample(book, "Lista Mariela Quintana 11-4567-8901.xlsx") },
    ...{ told: [], before: null, fault: null, ...more },
  });
const clean = (text: string): void =>
  expect(text.split("\n").filter((line) => secrets.some((secret) => line.includes(secret)))).toEqual([]);

describe("what the AI gets (RNF-22)", () => {
  it("RNF-22: of the sheet: no person, phone, CUIT nor address, over the table, under it, in a column, a tab or the file's name", () => {
    const text = ask({});
    clean(text);
    for (const kept of [
      "Tornillo 3 mm",
      "103",
      "Martillo",
      "1250000.5",
      "Precios sin IVA",
      "Lista 2",
      "Pestaña 1",
    ])
      expect(text).toContain(kept);
    expect(text).toContain("Archivo: «Lista … … ….xlsx»");
  });

  it("RNF-22: only the columns a recipe reads go as they are; of any other, its title and how its cells look", () => {
    const other: SheetBook = [
      {
        name: "Lista",
        rows: [
          ["Código", "Detalle", "Precio", "Viajante", "IVA"],
          ...Array.from({ length: 20 }, (_, at) => [
            ...[`A${at}`, `Tornillo ${at} mm`, at === 9 ? "consultar a Dalmacio Ibarra" : 100 + at],
            ...["Ruperta Maidana", "21%"],
          ]),
        ],
      },
    ];
    const answered = "Gumersinda Rojas dice que la de Precio, no la de Bermúdez";
    const told = [{ asked: "¿Cuál?", userId: null, at: "", answered }];
    const text = ask({ sample: writerSample(other, "lista.xlsx"), told });
    for (const name of ["Ruperta", "Maidana", "Dalmacio", "Ibarra", "Gumersinda", "Rojas", "Bermúdez"])
      expect(text).not.toContain(name);
    for (const kept of [
      "Viajante",
      "Xxxxxxx Xxxxxxx",
      "consultar a",
      "Tornillo 3 mm",
      "21%",
      "dice que la de Precio",
    ])
      expect(text).toContain(kept);
  });

  it("RNF-22: of what failed: the rows left and the reasons go as clean as the sheet", () => {
    const row = { sheet: "Mariela Quintana", row: 3 };
    const text = ask({
      fault: {
        products: [],
        unread: [
          { ...row, reason: "price: «Mariela Quintana» no es un número" },
          { ...row, reason: "price: «consultar» no es un número, en «Precio Unitario»" },
          { ...row, reason: "price: «Tel 11 4567-8901»" },
        ],
        left: contacts.map((cells) => ({
          ...{ ...row, why: "outside" as const },
          cells: cells.filter((cell) => cell !== null).map(String),
        })),
      },
    });
    clean(text);
    expect(text).toContain(
      "- Fila 3 de «Pestaña 1»: price: «consultar» no es un número, en «Precio Unitario»",
    );
    expect(text).toContain("Leyó 0 productos; 3 filas no se pudieron leer y 6 quedaron afuera.");
  });

  it("RNF-22: of what people said, a fault in words and the recipe before, too", () => {
    const text = ask({
      told: [
        {
          ...{ asked: "¿Hace falta algo de la hoja «Mariela Quintana»?", userId: null, at: "" },
          answered: "No, llamá al vendedor Ostrovsky, 11 4567-8901",
        },
      ],
      before: recipeWith({ sheets: { only: "Mariela Quintana" } }),
      fault: "No está la hoja «Mariela Quintana».",
    });
    clean(text);
    expect(text).toContain('"only":"Pestaña 1"');
    expect(text).toContain("No está la hoja «Pestaña 1».");
    expect(text).toContain("¿Hace falta algo de la hoja «Pestaña 1»? → No, llamá al vendedor");
  });

  it("RNF-22: a day in a name is no phone", () => {
    expect(plainFileName("Precios Ostrovsky 14-08-2026 45678901.xlsx")).toBe("Precios … 14-08-2026 ….xlsx");
  });

  it("RF-LP-02: a tab told by its number gets its own name back, also inside a recipe", () => {
    const names = tabNames(['Lo de "Ana"', "Lista"]);
    expect(names.withNames("En Pestaña 1 y Pestaña 9")).toBe('En Lo de "Ana" y Pestaña 9');
    expect(JSON.parse(names.withNames('{"only":"Pestaña 1"}', true))).toEqual({ only: 'Lo de "Ana"' });
    expect([names.aliasOf("Lista"), names.aliasOf("otra")]).toEqual(["Lista", ""]);
  });
});

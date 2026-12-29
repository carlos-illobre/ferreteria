// RF-VP-08 RF-VP-09 RF-VP-24 RF-VP-25, ADR-0059 §4: what Ferrebress adds to a sheet of any shape.
import { describe, expect, it } from "vitest";
import type { SheetViewTab } from "@backend/app/sheetView";
import { securityLimits } from "@shared/security/securityLimits";
import { knownSheet } from "./knownSheet";

// Every number of a row is marked, as sheetView does.
const tabOf = (rows: string[][]): SheetViewTab => {
  const width = Math.max(...rows.map(({ length }) => length));
  return {
    name: "Lista",
    columns: Array.from({ length: width }, (_, at) => ({ at, width: null })),
    rows: rows.map((cells, at) => ({
      n: at + 1,
      cells,
      numbers: cells.flatMap((cell, place) => (/^[\d.]+,\d+$|^\d{1,3}(\.\d{3})*$/.test(cell) ? [place] : [])),
    })),
    hiddenRows: 0,
    hiddenColumns: 0,
  };
};
const ids = new Map([
  ["B-1", "p1"],
  ["B-2", "p2"],
  ["M-1", "p3"],
  ["M-2", "p4"],
  ["1234", "p5"],
]);
const productsOf = (rows: string[][]) => knownSheet(tabOf(rows), ids).rows.map(({ products }) => products);

describe("knownSheet", () => {
  const list = [
    ["PROVEEDOR EJEMPLO", "", "", "Lista 31"],
    ["Precios sin IVA"],
    ["Código", "Marca", "Descripción", "Precio"],
    ["Grupo 01", "Herrajes"],
    ["B-1", "ACME", "Bisagra munición de hierro", "10,00"],
    ["B-9", "ACME", "Bisagra sin leer", "consultar"],
    ["B-2", "ACME", "Bisagra piano bronceada", "20,00"],
  ];

  it("RF-VP-08: each row with a product's code is that product; the others, none", () => {
    const whole = { from: 0, to: 3 };
    expect(productsOf(list)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      [{ id: "p1", ...whole }],
      undefined,
      [{ id: "p2", ...whole }],
    ]);
  });

  it("RF-VP-09: the header is the widest row of only texts over the first product; the names, the longest texts", () => {
    expect(knownSheet(tabOf(list), ids)).toMatchObject({ head: 2, nameColumn: 2 });
  });

  it("RNF-30, RF-VP-25: a row has at most sheetRowProducts, in the columns with more codes", () => {
    const { sheetRowProducts } = securityLimits;
    // One code all along the row, and the two of a real list at its end.
    const wide = ["B-1", "B-2"].map((code) => [...Array.from({ length: 30 }, () => "M-1"), code]);
    const [first] = productsOf(wide);
    expect(first).toHaveLength(sheetRowProducts);
    expect(first?.at(-1)?.id).toBe("p1");
  });

  it("RNF-20, RF-VP-09: a header under more rows than a phone draws at once is not known; the products are", () => {
    const { sheetRowsOverHead } = securityLimits;
    const under = (count: number) =>
      knownSheet(tabOf([...Array.from({ length: count }, () => ["Nota"]), ...list.slice(2)]), ids);
    expect(under(sheetRowsOverHead).head).toBe(sheetRowsOverHead);
    const far = under(sheetRowsOverHead + 1);
    expect(far.head).toBeNull();
    expect(far.rows.filter(({ products }) => products)).toHaveLength(2);
  });

  it("RF-VP-09: a sheet without a header has none", () => {
    expect(knownSheet(tabOf([["Solo una nota"], ["B-1", "Bisagra", "10,00"]]), ids).head).toBeNull();
  });

  it("RF-VP-04: a sheet nobody read stays as it is", () => {
    const tab = tabOf(list);
    expect(knownSheet(tab, new Map())).toEqual({ ...tab, head: null, nameColumn: null });
  });

  it("RF-VP-25: two products in a row, separated by an empty column", () => {
    const rows = [
      ["Cód.", "Bisagras", "Precio", "", "Cód.", "Manijas", "Precio"],
      ["B-1", "Bisagra", "10,00", "", "M-1", "Manija", "30,00"],
      ["B-2", "Bisagra", "20,00", "", "M-2", "Manija", "40,00"],
      ["B-2", "Bisagra", "20,00"],
    ];
    const [left, right] = [
      { from: 0, to: 3 },
      { from: 4, to: 6 },
    ];
    expect(productsOf(rows).slice(1)).toEqual([
      [
        { id: "p1", ...left },
        { id: "p3", ...right },
      ],
      [
        { id: "p2", ...left },
        { id: "p4", ...right },
      ],
      [{ id: "p2", ...left }],
    ]);
    expect(knownSheet(tabOf(rows), ids)).toMatchObject({ head: 0, nameColumn: null });
  });

  it("RF-VP-25: without an empty column, each block starts as far before its code as the first", () => {
    const rows = [
      ["ACME", "B-1", "10,00", "OTRA", "M-1", "30,00"],
      ["ACME", "B-2", "20,00", "OTRA", "M-2", "40,00"],
    ];
    expect(productsOf(rows)[0]).toEqual([
      { id: "p1", from: 0, to: 2 },
      { id: "p3", from: 3, to: 5 },
    ]);
  });

  it("ADR-0059 §4: a code kept as a number is compared by its value, not by how it is shown", () => {
    expect(productsOf([["1.234", "Tuerca"]])).toEqual([[{ id: "p5", from: 0, to: 1 }]]);
  });

  it("ADR-0059 §4: a quantity that is also somebody's code links nothing", () => {
    const many = new Map([
      ["100", "p9"],
      ...Array.from({ length: 9 }, (_, at) => [`C-${at}`, `c${at}`] as const),
    ]);
    const rows = Array.from({ length: 9 }, (_, at) => [`C-${at}`, "Tuerca", "100"]);
    const linked = knownSheet(tabOf(rows), many).rows.flatMap(({ products }) => products ?? []);
    expect(linked.map(({ id }) => id)).toEqual(Array.from({ length: 9 }, (_, at) => `c${at}`));
  });

  it("RF-VP-09: a sheet of codes and prices has no column of names", () => {
    expect(knownSheet(tabOf([["B-1", "10,00"]]), ids).nameColumn).toBeNull();
  });
});

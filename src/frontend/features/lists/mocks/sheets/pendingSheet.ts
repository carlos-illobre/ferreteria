// CU-27 RF-VP-04: an invented sheet nobody read yet: a table per kind of bolt, by size, that starts at B2.
import type { SheetTab } from "@shared/lists/sheetTypes";
import { mockMoney, mockTab, type MockRow } from "./mockTab";

const kinds = [
  "BULON HEXAGONAL GRADO 2",
  "BULON HEXAGONAL GRADO 5",
  "BULON CABEZA REDONDA",
  "TUERCA HEXAGONAL",
  "ARANDELA PLANA",
];
const lengths = ['1/2"', '3/4"', '1"', '1 1/2"', '2"', '3"'];
const sizes = ['1/4"', '5/16"', '3/8"', '7/16"', '1/2"', '5/8"', '3/4"'];

const priceOf = (kind: number, size: number, length: number): string =>
  size + length > 9 ? "-" : mockMoney((900 + size * 640 + length * 410) * (1 + kind * 0.31));

const tableOf = (name: string, kind: number): MockRow[] => [
  { cells: ["", name] },
  { cells: ["", "Medida", ...lengths] },
  ...sizes.map((size, i) => ({
    cells: ["", size, ...lengths.map((_, k) => priceOf(kind, i, k))],
    numbers: [2, 3, 4, 5, 6, 7],
  })),
  { cells: [] },
];

const unknown = { head: null, nameColumn: null };

export const pendingSheet = (): SheetTab[] => [
  mockTab(
    "Bulones",
    [
      { cells: ["", "BULONERA OESTE (inventada)", "", "", "", "Vigencia:", "07/12/2026"] },
      { cells: ["", "Bulones, tuercas y arandelas · precio por ciento · más IVA"] },
      { cells: [] },
      ...kinds.flatMap(tableOf),
    ],
    { ...unknown, first: 2 },
  ),
  mockTab("Notas", [{ cells: ["Pedido mínimo: $ 150.000"] }], unknown),
];

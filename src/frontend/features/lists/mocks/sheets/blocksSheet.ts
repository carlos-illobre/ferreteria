// CU-27 RF-VP-25: an invented sheet with two blocks of products side by side.
import type { SheetTab } from "@shared/lists/sheetTypes";
import { mockMoney, mockNoise, mockTab, type MockRow } from "./mockTab";

const left = [
  "BISAGRA MUNICION HIERRO",
  "BISAGRA PIANO BRONCEADA",
  "CERRADURA DE EMBUTIR",
  "PASADOR DE HIERRO REFORZADO",
  "CERROJO DOBLE PALETA",
];
const right = [
  "CORREDERA TELESCOPICA ZINCADA",
  "MANIJA BARRAL ACERO",
  "TIRADOR PLASTICO",
  "CORREDERA CIERRE SUAVE",
];

const leftCells = (at: number): string[] => [
  `B-${100 + at}`,
  `${left[at % 5]} ${50 + (at % 9) * 25} MM`,
  mockMoney(600 + mockNoise(at) * 16000),
];
const rightCells = (at: number): string[] => [
  `C-${400 + at}`,
  `${right[at % 4]} ${250 + (at % 7) * 50} MM`,
  String(6 + (at % 3) * 6),
  mockMoney(900 + mockNoise(at + 400) * 22000),
];

// The block on the right is shorter.
const rowOf = (at: number): MockRow => {
  const one = { id: `mock-left-${at}`, from: 0, to: 3 };
  if (at >= 121) return { cells: leftCells(at), numbers: [2], products: [one] };
  return {
    cells: [...leftCells(at), "", ...rightCells(at)],
    numbers: [2, 6, 7],
    products: [one, { id: `mock-right-${at}`, from: 4, to: 7 }],
  };
};

export const blocksSheet = (title: string): SheetTab[] => [
  mockTab(
    "Hoja1",
    [
      { cells: [title, "", "", "", "Lista N° 31 - Diciembre 2026"] },
      { cells: ["Los precios NO incluyen IVA. Bonificación 5% por pago contado."] },
      { cells: [] },
      {
        cells: [
          "Cód.",
          "Bisagras y cerraduras",
          "Precio",
          "",
          "Cód.",
          "Correderas y manijas",
          "x caja",
          "Precio",
        ],
      },
      ...Array.from({ length: 164 }, (_, at) => rowOf(at)),
    ],
    { head: 3, nameColumn: null },
  ),
];

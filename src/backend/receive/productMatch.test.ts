// Linking a line read to a product of its supplier without AI (ADR-0034 §4, RF-CO-02, RF-CO-08).
import { describe, expect, it } from "vitest";
import { productMatch, type SupplierProduct } from "./productMatch";

// [id, supplier's code, search text, barcodes]
const product = ([id, code, searchText, barcodes = []]: [
  string,
  string | null,
  string,
  string[]?,
]): SupplierProduct => ({
  ...{ id, code, name: id, brand: null, searchText, unitsPerPack: null, barcodes },
});

const products = [
  product(["wrench", "PZA AJ P6", 'llave ajustable profesional 6" serie 700 cr-v bulit', ["7798456777991"]]),
  product(["tape", "3MELAIUH0464", "cinta aisladora 3m temflex 1550 azul 20 m"]),
  product(["valve", null, "llave de paso 1/2"]),
];

describe("productMatch", () => {
  it.each([
    ["ADR-0034 §4: by the supplier's code, without spaces nor case", "pza aj p6", "anything", "wrench"],
    ["ADR-0034 §4: by barcode", "7798456777991", "anything", "wrench"],
    [
      "ADR-0034 §4: by the words, shortened as a delivery note writes them",
      null,
      'LLAVE AJUST. PROF 6" 700',
      "wrench",
    ],
    ["ADR-0034 §4: an unknown code goes on to the words", "X-1", "CINTA AISL 1550 AZ 20M", "tape"],
    ["ADR-0034 §4: a provisional product by its words", "", "Llave de paso 1/2", "valve"],
    ["RF-CO-08: too far from every product, none", null, "Pinza pico loro 10", null],
    ["RF-CO-08: nothing to compare, none", null, "- .", null],
  ])("%s", (...[, code, text, id]) => {
    expect(productMatch(products, { code, text })?.id ?? null).toBe(id);
  });
});

// RNF-20 `time.search` (ADR-0029 §5 and §8): a search among 50.000 products takes under 0,1 s of processor. On the phone
// it is several times slower than here, so the budget is a quarter: past it, the order goes back to be thought again.
import { expect, it } from "vitest";
import { fastestMs } from "@modules/bpmn/shared/cpuFixtures";
import { productSearchText } from "@shared/catalog/productSearchText";
import type { CatalogRow } from "@shared/catalog/types";
import { mockRows } from "../DeviceCatalog/mocks/mockRows";
import { rankProducts, searchProducts } from "./searchProducts";

const kinds = [
  "Llave",
  "Tornillo",
  "Mecha",
  "Silicona",
  "Cinta",
  "Cable",
  "Disco",
  "Pinza",
  "Codo",
  "Pincel",
];
const [any] = mockRows as [CatalogRow];

const rowOf = (index: number): CatalogRow => {
  const kind = kinds[index % kinds.length] ?? "";
  const row = {
    ...any,
    // Shuffled, so the best ones are not the first.
    id: String((index * 7919) % 50_000).padStart(5, "0"),
    name: `${kind} serie ${index % 900} de ${index % 47} mm ${(index * 31) % 977}`,
    brand: `Marca ${index % 200}`,
    code: `C${(index * 104_729) % 1_000_003}`,
    presentation: `Blister ${index % 9}`,
  };
  return {
    ...row,
    searchText: productSearchText(row),
    stock: index % 3 ? null : index % 5,
    isCounted: index % 3 === 0,
  };
};
const rows = Array.from({ length: 50_000 }, (_, index) => rowOf(index));
const ranks = new Map(
  Array.from({ length: 3000 }, (_, index) => [String(index * 16).padStart(5, "0"), index]),
);

// The fastest of several rounds: another load on the machine only adds time.
const fastest = (typed: string): number =>
  Math.min(
    ...Array.from({ length: 6 }, () => fastestMs(() => searchProducts(rows, typed.split(" "), { ranks }))),
  );

it.each(["m", "llave", "llave 8", "serie de mm 8", "tornillos", "zzz"])(
  "RF-VE-14 RNF-20: «%s» among 50.000 products",
  (typed) => {
    expect(fastest(typed)).toBeLessThan(25);
  },
);

// Productos draws 60 at a time; a list gone down a lot asks for hundreds.
it.each([60, 600])("RF-VE-14 RNF-20: the first %i of Productos, with one letter", (limit) => {
  const run = (): void => void rankProducts(rows, ["m"], { ranks, limit });
  expect(Math.min(...Array.from({ length: 6 }, () => fastestMs(run)))).toBeLessThan(25);
});

// RF-LP-02 RF-LP-21 ADR-0067 §8: the products of a new format a person is asked about: not the first ones, but the ones where taking
// another column, or the pack for the unit, shows the most.
import { shownNumbers } from "../seen/shownNumbers";
import type { Product } from "./causeTypes";
import { outOfFamily } from "./outOfLine";
import type { Settling } from "./settling";

const countBy = <Key>(products: Product[], keyOf: (product: Product) => Key): Map<Key, number> => {
  const count = new Map<Key, number>();
  for (const product of products) count.set(keyOf(product), (count.get(keyOf(product)) ?? 0) + 1);
  return count;
};

// How many times the price read is the largest of the other amounts of its row.
// Nothing to compare with in a row that is hidden, or that nobody knows.
const gapOf = ({ seen }: Settling, { sheet: tab, place, listPriceE4 }: Product): number => {
  if (!place) return 0;
  const cells = seen.rowAt(tab, place.row) ?? [];
  const amounts = cells
    .filter(({ isNumber }) => isNumber)
    .flatMap(({ text, column }) => shownNumbers(text, seen.marksOf({ tab, row: 0, column })))
    .map(({ value }) => value * 10_000)
    .filter((amount) => amount !== listPriceE4);
  return Math.max(0, ...amounts) / Math.max(1, listPriceE4);
};

const most = (products: Product[], valueOf: (product: Product) => number): Product | undefined => {
  let best: { product: Product; value: number } | undefined;
  for (const product of products) {
    const value = valueOf(product);
    if (!best || value > best.value) best = { product, value };
  }
  return best?.product;
};

export const isByPack = ({ unitsPerPack }: Product): boolean => (unitsPerPack ?? 1) > 1;

// Every product, those first.
export const misleading = (settling: Settling): Product[] => {
  const all = [...settling.products.values()];
  // One whose price could not be read has its own question.
  const priced = all.filter(({ place }) => place?.price);
  const products = priced.length ? priced : all;
  const rates = countBy(products, ({ vatRateE2 }) => vatRateE2);
  const found = [
    // What looks odd beside its own sizes goes first.
    ...outOfFamily(priced).slice(0, 2),
    products.find(isByPack),
    products.find(({ offerPriceE4 }) => offerPriceE4 !== null),
    most(products, (product) => gapOf(settling, product)),
    most(products, ({ vatRateE2 }) => -Number(rates.get(vatRateE2))),
    most(products, ({ listPriceE4 }) => listPriceE4),
    most(products, ({ listPriceE4 }) => -listPriceE4),
    products.find(({ listPriceE4 }) => listPriceE4 % 10_000 !== 0),
    ...products,
  ];
  return [...new Set(found.filter((product) => product !== undefined))];
};

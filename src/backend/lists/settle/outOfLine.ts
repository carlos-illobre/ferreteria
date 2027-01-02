// RF-LP-21 ADR-0067 §8: the price of a product that has none of before to compare it with, against the sizes beside it and against the same product of
// other suppliers.
import { importRules } from "../importRules";
import { foldCell } from "../recipe/foldText";
import type { Product } from "./causeTypes";
import type { InForceProduct } from "./inForce";
import { nameKey } from "./nameWords";
import { groupBy, type Settling } from "./settling";

// «Cinta 12 mm», «Cinta 24 mm»: the same thing in several sizes, one number apart.
const familyOf = ({ name, brand, sheet }: Product): string =>
  `${foldCell(name).replace(/\d+(?:[.,/]\d+)*/g, "#")} ${brand} ${sheet}`;

// Far from the ones right before and right after it, which are its nearest sizes.
export const outOfFamily = (products: Product[]): Product[] =>
  [...groupBy(products, familyOf).values()].flatMap((family) =>
    family.filter(({ listPriceE4 }, at) => {
      const [before, after] = [family[at - 1], family[at + 1]];
      if (!before || !after) return false;
      const [low, high] = [before.listPriceE4, after.listPriceE4].sort((one, other) => one - other) as [
        number,
        number,
      ];
      const most = importRules.familyChange;
      return listPriceE4 > high * most || listPriceE4 < low / most;
    }),
  );

interface Known {
  supplier: string;
  one: InForceProduct;
}

// What other suppliers have in force, by what may say it is the same product.
const knownBy = ({ others }: Settling): Map<string, Known> => {
  const all = Object.entries(others).flatMap(([supplier, { products, symbolicE4 }]) =>
    products.filter(({ priceE4 }) => priceE4 > symbolicE4).map((one) => ({ supplier, one })),
  );
  return new Map(all.flatMap((known) => keysOf(known.one).map((key) => [key, known] as const)));
};

// With fewer words, a name is of many things.
const fewestWords = 4;
const keysOf = ({ name, barcodes }: { name: string; barcodes: string[] }): string[] => {
  const key = nameKey(name);
  return [...barcodes, ...(key.split(" ").length >= fewestWords ? [key] : [])];
};

export interface Elsewhere {
  supplier: string;
  products: Product[];
}

// The same thing, several times dearer or cheaper than another supplier's: it may be of another pack, or ten times its price.
export const outOfOthers = (settling: Settling, products: Product[]): Elsewhere[] => {
  const known = knownBy(settling);
  const most = importRules.familyChange;
  const found = products.flatMap((product) => {
    const same = keysOf(product).flatMap((key) => known.get(key) ?? [])[0];
    const ratio = same ? product.listPriceE4 / same.one.priceE4 : 1;
    return same && (ratio > most || ratio < 1 / most) ? [{ product, supplier: same.supplier }] : [];
  });
  return [...groupBy(found, ({ supplier }) => supplier)].map(([supplier, group]) => ({
    supplier,
    products: group.map(({ product }) => product),
  }));
};

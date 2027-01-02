// RF-LP-21 ADR-0067 §8: the price of a product that has none of before to compare it with, against what the same file says: the other amounts of its row, which keep a
// proportion in nearly all of them.
import { importRules } from "../importRules";
import type { AmountPlace, ProductPlace } from "../parsedList";
import type { SeenCell } from "../seen/seenBook";
import type { Product } from "./causeTypes";
import { amountAt } from "./cellChoice";
import { groupBy, type Settling } from "./settling";

interface Ratio {
  product: Product;
  // How many times its price the other amount is.
  ratio: number;
}

// The same proportion, with the cents a small price rounds.
const isClose = (one: number, other: number): boolean => Math.abs(one / other - 1) < 0.006;
const isWhole = (ratio: number): boolean => ratio >= 1 && isClose(ratio, Math.round(ratio));

// «El doble»: a mark-up a person chose for one product.
const mostByHand = 3.5;

const amountsOf = (settling: Settling, product: Product): { column: number; value: number }[] => {
  const { sheet: tab } = product;
  const { row, price } = product.place as ProductPlace & { price: AmountPlace };
  const own = price.cells.map(({ column }) => column);
  // A row nobody sees was asked about already.
  const cells = settling.seen.rowAt(tab, row) as SeenCell[];
  return cells
    .filter(({ column, isNumber }) => isNumber && !own.includes(column))
    .flatMap(({ column }) => {
      const value = amountAt(settling, { tab, row, column });
      return value ? [{ column, value }] : [];
    });
};

// The ratios enough rows share: one that few have is not the supplier's.
const usualOf = (ratios: Ratio[]): number[] => {
  const sorted = ratios.map(({ ratio }) => ratio).sort((one, other) => one - other);
  const least = Math.max(importRules.fewest, sorted.length * importRules.usualShare);
  const found: number[] = [];
  let from = 0;
  for (let at = 1; at <= sorted.length; at += 1) {
    if (at < sorted.length && isClose(sorted[at] as number, sorted[from] as number)) continue;
    if (at - from >= least) found.push(sorted[from] as number);
    from = at;
  }
  return found;
};

const isFarFrom = (usual: number[], ratio: number): boolean => {
  const most = 1 + importRules.usualChange;
  return ratio > Math.max(...usual) * most || ratio < Math.min(...usual) / most;
};

// In nearly all the rows one of the usual ones: the few that have none are asked about. Where many have one of their own, as a discount that changes with
// each product, only what is far from all of them.
const unusual = (ratios: Ratio[]): Product[] => {
  const usual = usualOf(ratios);
  // The price of a pack is as many times the one of the unit as it brings.
  const isByPacks =
    ratios.filter(({ ratio }) => isWhole(ratio)).length >= ratios.length * importRules.keptShare;
  const isKnown = (ratio: number): boolean => isWhole(ratio) && (isByPacks || ratio < mostByHand);
  const found = ratios.filter(({ ratio }) => !isKnown(ratio) && !usual.some((one) => isClose(ratio, one)));
  if (!usual.length || found.length > ratios.length * (1 - importRules.keptShare)) return [];
  const isFixed = usual.length === 1 || found.length <= ratios.length * importRules.fewUnusual;
  const odd = isFixed ? found : found.filter(({ ratio }) => isFarFrom(usual, ratio));
  return odd.map(({ product }) => product);
};

export const outOfProportion = (settling: Settling, products: Product[]): Product[] => {
  const all = products.flatMap((product) =>
    amountsOf(settling, product).map(({ column, value }) => ({
      ...{ product, key: `${column} ${product.sheet}` },
      ratio: (value * 10_000) / product.listPriceE4,
    })),
  );
  const found = [...groupBy(all, ({ key }) => key).values()].flatMap(unusual);
  return [...new Set(found)];
};

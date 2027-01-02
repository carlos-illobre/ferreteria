// RF-LP-20 RF-LP-21 ADR-0067 §8: the new list against the one in force, product by product: a price far from the one it had, one that is
// its neighbour's, the suggested one in its place, and another VAT rate.
import { importRules } from "../importRules";
import type { AmountPlace, ProductDatum, ProductPlace } from "../parsedList";
import type { Product } from "./causeTypes";
import type { InForceProduct } from "./inForce";
import { raise, unsettled } from "./raise";
import { titleOver } from "./cellChoice";
import { groupBy, type Settling } from "./settling";

interface Pair {
  product: Product;
  before: InForceProduct;
  // 1.1 is 10 % up.
  ratio: number;
}

const pairsOf = (settling: Settling, datum: ProductDatum): Pair[] => {
  const least = settling.inForce?.symbolicE4 ?? 0;
  return unsettled(settling, datum).flatMap((product) => {
    const before = settling.before.get(product.code);
    if (!before || before.priceE4 <= least) return [];
    return [{ product, before, ratio: product.listPriceE4 / before.priceE4 }];
  });
};

const isNear = (one: number, other: number, by: number): boolean => Math.abs(one / other - 1) <= by;

// The ones without a place are waiting already.
const rowOf = ({ product }: Pair): number => (product.place as ProductPlace).row;
const placeOrder = (one: Pair, other: Pair): number =>
  one.product.sheet.localeCompare(other.product.sheet) || rowOf(one) - rowOf(other);

// As many in a row as it takes not to be by chance.
const runsOf = <Item>(items: Item[], holds: (at: number) => boolean): Item[] => {
  const found: Item[] = [];
  let from = 0;
  for (let at = 0; at <= items.length; at += 1) {
    if (at < items.length && holds(at)) continue;
    if (at - from >= importRules.fewestInRun) found.push(...items.slice(from, at));
    from = at + 1;
  }
  return found;
};

const median = (values: number[]): number =>
  [...values].sort((one, other) => one - other)[Math.floor(values.length / 2)] ?? 1;

// A stretch of prices moved some rows: each one is the one its neighbour had, with the usual rise or without it.
const slid = (pairs: Pair[]): Product[] => {
  const ordered = [...pairs].sort(placeOrder);
  const rise = median(ordered.map(({ ratio }) => ratio));
  const isNeighbours = (at: number, by: number): boolean => {
    const [one, other] = [ordered[at], ordered[at + by]];
    if (!one || !other || isNear(one.before.priceE4, other.before.priceE4, 0.001)) return false;
    return [1, rise].some(
      (usual) =>
        !isNear(one.ratio, usual, 0.001) &&
        isNear(one.product.listPriceE4, other.before.priceE4 * usual, 0.001),
    );
  };
  const found = [1, -1, 2, -2, 3, -3].flatMap((by) => runsOf(ordered, (at) => isNeighbours(at, by)));
  return [...new Set(found)].map(({ product }) => product);
};

// How many times one price is the other; null: it has not both.
const shareOf = (price: number, suggested: number | null): number | null =>
  suggested ? price / suggested : null;

// The price and the suggested one changed places.
const swapped = (pairs: Pair[]): Product[] => {
  const found = pairs.filter(({ product, before }) => {
    const now = shareOf(product.listPriceE4, product.supplierPriceE4);
    const then = shareOf(before.priceE4, before.suggestedE4);
    return now !== null && then !== null && !isNear(then, 1, 0.03) && isNear(now, 1 / then, 0.02);
  });
  return found.length >= importRules.fewestInRun ? found.map(({ product }) => product) : [];
};

export const placeCauses = (settling: Settling): void => {
  const shared = { kind: "slide", datum: "price" } as const;
  raise(settling, {
    ...{ ...shared, key: "slide", products: slid(pairsOf(settling, "price")) },
    reason: "Cada precio es el que tenía el producto de al lado: la columna puede estar corrida.",
  });
  raise(settling, {
    ...{ ...shared, key: "swapped", products: swapped(pairsOf(settling, "price")) },
    reason: "El precio y el precio sugerido cambiaron de lugar.",
  });
};

const columnOf = (settling: Settling, { place }: Product): string =>
  (place as ProductPlace & { price: AmountPlace }).price.cells
    .map((cell) => titleOver(settling, cell) ?? cell.column)
    .join(" ");

// Three times the price and a third of it are as far from the usual.
export const jumpCauses = (settling: Settling): void => {
  const { usualChange } = importRules;
  const far = pairsOf(settling, "price").filter(
    ({ ratio }) => ratio > 1 + usualChange || ratio < 1 / (1 + usualChange),
  );
  const keyOf = ({ product, ratio }: Pair): string =>
    `jump ${columnOf(settling, product)} ${ratio > 1 ? "up" : "down"}`;
  for (const [key, group] of groupBy(far, keyOf))
    raise(settling, {
      ...{ key, kind: "jump", datum: "price", products: group.map(({ product }) => product) },
      reason: `El precio ${key.endsWith("up") ? "sube" : "baja"} mucho más de lo usual.`,
    });
};

const packOf = (units: number | null): number => units ?? 1;

export const packCauses = (settling: Settling): void => {
  const products = unsettled(settling, "pack").filter(({ code, unitsPerPack }) => {
    const before = settling.before.get(code);
    return before && !isNear(packOf(unitsPerPack), packOf(before.unitsPerPack), importRules.samePack);
  });
  raise(settling, {
    ...{ key: "pack", kind: "jump", datum: "pack", products },
    reason: "El bulto no trae lo que traía en la lista anterior.",
  });
};

export const rateCauses = (settling: Settling): void => {
  const otherRate = pairsOf(settling, "vat").filter(
    ({ product, before }) =>
      product.vatRateE2 !== null && before.vatRateE2 !== null && product.vatRateE2 !== before.vatRateE2,
  );
  for (const [key, group] of groupBy(otherRate, ({ product }) => `vatRate ${product.vatRateE2}`))
    raise(settling, {
      ...{ key, kind: "jump", datum: "vat", products: group.map(({ product }) => product) },
      reason: "El IVA de estos productos no es el de la lista anterior.",
    });
};

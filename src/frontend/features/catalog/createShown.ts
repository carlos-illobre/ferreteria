// RF-VE-14, RF-IN-14: the products of the list. With something typed, the ones the finder finds, in its order; with nothing,
// as they come. A few are drawn, and more as the end comes near: drawing all takes minutes with a whole catalog.
import { computed, signal, type ReadonlySignal } from "@preact/signals";
import { matches, rankProducts } from "@domain/ProductFinder/searchProducts";
import { wordsOf } from "@domain/ProductFinder/typedWord";
import type { Product } from "@shared/sell/types";
import { filterProducts, type StockFilter } from "./filterProducts";

export interface ShownOf {
  products: ReadonlySignal<Product[]>;
  // The place of each one among the best sellers.
  ranks: ReadonlySignal<ReadonlyMap<string, number>>;
  query: ReadonlySignal<string>;
  stock: ReadonlySignal<StockFilter>;
  supplier: ReadonlySignal<string | null>;
}

export interface Shown {
  // The words typed, as they are searched.
  words: ReadonlySignal<string[]>;
  // Another one: another list, from its start.
  listKey: ReadonlySignal<string>;
  // The ones to draw, of the total.
  shown: ReadonlySignal<Product[]>;
  total: ReadonlySignal<number>;
  showMore: () => void;
  // RF-VE-19: whether the list, with its filters, would have something.
  finds: (query: string) => boolean;
}

const STEP = 60;

export const createShown = ({ products, ranks, query, stock, supplier }: ShownOf): Shown => {
  const words = computed(() => wordsOf(query.value));
  const filterKey = computed(() => `${stock.value}|${supplier.value ?? ""}`);
  const listKey = computed(() => `${filterKey.value}|${words.value.join(" ")}`);
  const asked = signal({ key: "", count: STEP });
  const count = computed(() => (asked.value.key === listKey.value ? asked.value.count : STEP));
  const left = computed(() =>
    filterProducts(products.value, { stock: stock.value, supplier: supplier.value }),
  );
  // What was in sight of this same list: the order stays while somebody looks at it.
  let seen: { key: string; ids: Set<string> } = { key: "", ids: new Set() };
  const stillSeen = (): Product[] => {
    if (seen.key !== listKey.value) return [];
    const now = new Map(
      left.value.filter(({ id }) => seen.ids.has(id)).map((product) => [product.id, product]),
    );
    return [...seen.ids]
      .flatMap((id) => now.get(id) ?? [])
      .filter((product) => matches(product, words.value));
  };
  const typed = (): { shown: Product[]; total: number } => {
    const found = rankProducts(left.value, words.value, { ranks: ranks.value, limit: count.value });
    const before = stillSeen();
    const ids = new Set(before.map(({ id }) => id));
    const shown = [...before, ...found.products.filter(({ id }) => !ids.has(id))].slice(0, count.value);
    seen = { key: listKey.value, ids: new Set(shown.map(({ id }) => id)) };
    return { shown, total: found.total };
  };
  const list = computed(() =>
    words.value.length ? typed() : { shown: left.value.slice(0, count.value), total: left.value.length },
  );
  return {
    words,
    listKey,
    shown: computed(() => list.value.shown),
    total: computed(() => list.value.total),
    finds: (said) => left.value.some((product) => matches(product, wordsOf(said))),
    showMore: () => (asked.value = { key: listKey.value, count: count.value + STEP }),
  };
};

// RF-VE-14: Productos searches as the finder does: the same words find the same products, in the same order. It shows them
// all, drawn a few at a time, and the order stays while what is typed does.
import { type Signal, signal } from "@preact/signals";
import { beforeEach, describe, expect, it } from "vitest";
import { counted, product, search, soldInOrder } from "@domain/ProductFinder/searchFixtures";
import type { Product } from "@shared/sell/types";
import type { CatalogData } from "./catalogData";
import { type Catalog, createCatalog } from "./createCatalog";

const data = {
  query: "",
  supplier: null,
  openId: null,
  suppliers: [],
  markups: [],
} as unknown as CatalogData;
let products: Signal<Product[]>;
let ranks: Signal<ReadonlyMap<string, number>>;
let catalog: Catalog;
const shownIds = (): string[] => catalog.shown.value.map(({ id }) => id);

const open = (list: Product[]): void => {
  products = signal(list);
  ranks = signal(new Map());
  catalog = createCatalog(data, { products, prep: signal(null), ranks });
};
const many = (count: number): Product[] =>
  Array.from({ length: count }, (_, index) => product(`Llave ${String(index).padStart(3, "0")}`));

beforeEach(() => {
  open([]);
  catalog.query.value = "";
  catalog.stock.value = "all";
  catalog.supplier.value = null;
});

describe("RF-VE-14: as the finder", () => {
  const list = [
    "Portallave",
    "Llavero",
    "Set llaves 8",
    "Llave 18",
    "Llave 8mm",
    "Tornillo",
    "Atornillador",
  ].map((name) => product(name));

  it.each(["llave", "llaves", "llave 8", "LLAVE  8 ", "tornillos", "zzz"])(
    "«%s»: the same, in the same order",
    (typed) => {
      open(list);
      catalog.query.value = typed;
      expect(shownIds()).toEqual(search(typed, list));
      expect(catalog.total.value).toBe(search(typed, list).length);
    },
  );

  it("also what there is and what sells most", () => {
    const some = [counted("Llave a", 0), product("Llave b"), product("Llave c")];
    open(some);
    ranks.value = soldInOrder("Llave a", "Llave c");
    catalog.query.value = "llave";
    expect(shownIds()).toEqual(["Llave c", "Llave b", "Llave a"]);
  });

  it("with the filters: only of the ones they leave", () => {
    open([product("Llave a", { supplier: "3GE" }), product("Llave b"), counted("Llave c", 0)]);
    catalog.query.value = "llave";
    catalog.supplier.value = "ERPA";
    expect(shownIds()).toEqual(["Llave b", "Llave c"]);
    catalog.stock.value = "out";
    expect(shownIds()).toEqual(["Llave c"]);
  });

  it("nothing typed: as they come, whatever sells", () => {
    open(list);
    ranks.value = soldInOrder("Tornillo");
    for (const nothing of ["", "   "]) {
      catalog.query.value = nothing;
      expect(shownIds()).toEqual(list.map(({ id }) => id));
    }
  });
});

describe("RF-VE-14: a few at a time", () => {
  it.each(["", "llave"])("typed «%s»: 60, and 60 more each time; the count is of all", (typed) => {
    open(many(150));
    catalog.query.value = typed;
    expect([catalog.shown.value.length, catalog.total.value]).toEqual([60, 150]);
    const first = shownIds();
    catalog.showMore();
    expect(catalog.shown.value).toHaveLength(120);
    expect(shownIds().slice(0, 60)).toEqual(first);
    catalog.showMore();
    expect(shownIds()).toEqual(many(150).map(({ id }) => id));
  });

  it("another search or filter begins again with 60", () => {
    open(many(150));
    catalog.showMore();
    catalog.query.value = "llave";
    expect(catalog.shown.value).toHaveLength(60);
    catalog.showMore();
    catalog.stock.value = "uncounted";
    expect(catalog.shown.value).toHaveLength(60);
  });
});

describe("RF-VE-14: the order stays while somebody looks at it", () => {
  beforeEach(() => {
    open(["Llave a", "Llave b", "Llave c"].map((name) => product(name)));
    catalog.query.value = "llave";
    expect(shownIds()).toEqual(["Llave a", "Llave b", "Llave c"]);
  });

  it("one that sells out or sells more changes where it is; typing again puts it in its place", () => {
    products.value = [counted("Llave a", 0), product("Llave b"), product("Llave c")];
    ranks.value = soldInOrder("Llave c");
    expect(shownIds()).toEqual(["Llave a", "Llave b", "Llave c"]);
    expect(catalog.shown.value[0]?.stock).toBe(0);
    catalog.query.value = "llave ";
    expect(shownIds()).toEqual(["Llave a", "Llave b", "Llave c"]);
    catalog.query.value = "llav";
    expect(catalog.total.value).toBe(3);
    catalog.query.value = "llave";
    expect(shownIds()).toEqual(["Llave c", "Llave b", "Llave a"]);
  });

  it("a new one goes at the end, and one that no longer matches goes away", () => {
    products.value = [
      product("Llave 1"),
      product("Llave c"),
      product("Mecha", { id: "Llave b" }),
      product("Llave a"),
    ];
    expect(shownIds()).toEqual(["Llave a", "Llave c", "Llave 1"]);
    expect(catalog.total.value).toBe(3);
    products.value = [product("Llave 1"), product("Llave a")];
    expect(shownIds()).toEqual(["Llave a", "Llave 1"]);
  });

  it("and with more than are drawn, the ones seen stay first", () => {
    open(many(70));
    catalog.query.value = "llave";
    const seen = shownIds();
    products.value = [product("Llave"), ...many(70)];
    expect(shownIds()).toEqual(seen);
    catalog.showMore();
    expect(shownIds().slice(0, 60)).toEqual(seen);
    expect(shownIds()[60]).toBe("Llave");
    expect(shownIds()).toHaveLength(71);
  });
});

it("RF-VE-21: what was said is looked for in the list as it is filtered", () => {
  open([
    product("Llave combinada", { supplier: "ERPA" }),
    product("Pinza pico de loro", { supplier: "3GE" }),
  ]);
  expect([catalog.finds("pinzas"), catalog.finds("martillo")]).toEqual([true, false]);
  catalog.supplier.value = "ERPA";
  expect([catalog.finds("pinzas"), catalog.finds("llave")]).toEqual([false, true]);
});

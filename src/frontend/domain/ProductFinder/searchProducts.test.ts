// RF-VE-14: the five products the finder shows, and in which order.
import { describe, expect, it } from "vitest";
import { foldText } from "@modules/es-ar/shared/foldText";
import type { Product } from "@shared/sell/types";
import { products } from "../mocks/products";
import { searchProducts, type SearchOrder } from "./searchProducts";

const [any] = products as [Product];
const product = (name: string, more: Partial<Product> = {}): Product => ({
  ...any,
  id: name,
  name,
  brand: "",
  presentation: "",
  code: "",
  supplier: "ERPA",
  stock: null,
  isCounted: false,
  ...more,
});
const counted = (name: string, stock: number): Product => product(name, { stock, isCounted: true });
const soldInOrder = (...ids: string[]): SearchOrder["ranks"] => new Map(ids.map((id, index) => [id, index]));

const search = (typed: string, list: Product[], order: Partial<SearchOrder> = {}): string[] =>
  searchProducts(list, foldText(typed).split(/\s+/).filter(Boolean), { ranks: new Map(), ...order }).map(
    ({ id }) => id,
  );

describe("RF-VE-01: which ones", () => {
  it("those with every word typed, five at most", () => {
    const list = ["Llave 1", "Llave 2", "Mecha 3", "Llave 4", "Llave 5", "Llave 6", "Llave 7"].map((name) =>
      product(name),
    );
    expect(search("llave", list)).toEqual(["Llave 1", "Llave 2", "Llave 4", "Llave 5", "Llave 6"]);
    expect(search("mecha 7", list)).toEqual([]);
  });
});

describe("RF-VE-14, 1: the ones that match best", () => {
  it("a whole word, then the start of one, then inside, whatever the order they come in", () => {
    const list = ["Portallave", "Llaves surtidas", "Set (llave) corto"].map((name) => product(name));
    expect(search("llave", list)).toEqual(["Set (llave) corto", "Llaves surtidas", "Portallave"]);
  });

  it.each([
    "Llave 8mm",
    'Llave 8"',
    "Llave 8",
    "Llave 8 mm",
    "Llave 8x100",
    "Llave 100x8",
    "Llave S.8",
    "Llave 1-8",
  ])("«%s» has a whole 8", (whole) => {
    const list = ["Llave 80", whole].map((name) => product(name));
    expect(search("llave 8", list)[0]).toBe(whole);
  });

  it.each([
    "Llave 18mm",
    "Llave 800",
    'Llave 3/8"',
    "Llave 1,8",
    "Llave 1.8",
    'Llave 8/16"',
    "Llave 8,5 mm",
    "Llave M8",
  ])("«%s» does not: a whole one goes first, though it sells less", (other) => {
    const list = [other, "Llave zeta 8mm"].map((name) => product(name));
    expect(search("llave 8", list, { ranks: soldInOrder(other) })[0]).toBe("Llave zeta 8mm");
  });

  it("the best place of a word counts, not its first", () => {
    const list = [product("Llave serie 800 8 mm"), product("Llave serie 700 80 mm")];
    expect(search("llave 8", list)).toEqual(["Llave serie 800 8 mm", "Llave serie 700 80 mm"]);
  });

  it("what is typed may be a fraction, have marks or accents", () => {
    const list = ['Llave 13/8"', 'Llave 3/8"', "Unión (T) 20"].map((name) => product(name));
    expect(search("llave 3/8", list)).toEqual(['Llave 3/8"', 'Llave 13/8"']);
    expect(search('3/8"', list)[0]).toBe('Llave 3/8"');
    expect(search("unión (t)", list)).toEqual(["Unión (T) 20"]);
  });
});

describe("RF-VE-14, 2: what there is", () => {
  const list = [counted("Llave a", 0), counted("Llave b", -2), product("Llave c"), counted("Llave d", 3)];

  it("not counted is as good as in stock; known to have none goes after, though it sells more", () => {
    expect(search("llave", list, { ranks: soldInOrder("Llave a", "Llave d") })).toEqual([
      "Llave d",
      "Llave c",
      "Llave a",
      "Llave b",
    ]);
  });

  it("making an order to a supplier, the stock is not looked at", () => {
    const order = { ranks: soldInOrder("Llave a", "Llave d"), isBuying: true };
    expect(search("llave", list, order)).toEqual(["Llave a", "Llave d", "Llave b", "Llave c"]);
  });
});

describe("RF-VE-14, 3 and 4: the best sellers, and the fixed tie-break", () => {
  it("the ones that sell most; one never sold goes after, by name", () => {
    const list = ["Llave nueva", "Llave a", "Llave b", "Llave c"].map((name) => product(name));
    expect(search("llave", list, { ranks: soldInOrder("Llave c", "Llave b") })).toEqual([
      "Llave c",
      "Llave b",
      "Llave a",
      "Llave nueva",
    ]);
  });

  it("by name, brand, code, presentation and supplier, not by id nor by the order they came in", () => {
    const same = [
      product("Llave", { id: "1", supplier: "IXNOVA" }),
      product("Llave", { id: "3", supplier: "3GE" }),
      product("LLAVE", { id: "2", brand: "Bulit" }),
      product("Llave", { id: "0", brand: "Bulit", code: "9" }),
    ];
    expect(search("llave", same)).toEqual(["3", "1", "2", "0"]);
    expect(search("llave", [...same].reverse())).toEqual(["3", "1", "2", "0"]);
  });

  it("two alike in everything keep one order", () => {
    const twins = [product("Llave", { id: "b" }), product("Llave", { id: "a" })];
    expect(search("llave", twins)).toEqual(["a", "b"]);
    expect(search("llave", [...twins].reverse())).toEqual(["a", "b"]);
  });
});

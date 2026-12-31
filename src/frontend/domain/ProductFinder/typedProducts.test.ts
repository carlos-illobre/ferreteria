// What the finder shows for a whole barcode typed by a reader, and for anything else (RF-VE-01, RF-TE-14).
import { describe, expect, it } from "vitest";
import type { Product } from "@shared/sell/types";
import { product } from "./searchFixtures";
import { typedProducts } from "./typedProducts";
import { wordsOf } from "./typedWord";

const code = "7790000000001";
const list = [product("Cinta", { barcode: code }), product("Llave", { code, barcode: null })];
const typed = (text: string, products: Product[] = list): string[] =>
  typedProducts(products, wordsOf(text), { ranks: new Map() }).map(({ id }) => id);

describe("what the finder shows (RF-VE-01)", () => {
  it("RF-TE-14: a whole barcode is only its product", () => {
    expect(typed(code)).toEqual(["Cinta"]);
  });

  it("RF-VE-01: a code of no product, a short number, several words or nothing are searched as text", () => {
    expect(typed(code, list.slice(1))).toEqual(["Llave"]);
    expect(typed("7790")).toEqual(["Llave"]);
    expect(typed(`${code} llave`)).toEqual(["Llave"]);
    expect(typed("")).toEqual(typedProducts(list, [], { ranks: new Map() }).map(({ id }) => id));
  });
});

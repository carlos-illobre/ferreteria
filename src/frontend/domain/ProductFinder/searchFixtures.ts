// What the tests of the finder's order share: invented products with only what the order looks at, and a search.
import { foldText } from "@modules/es-ar/shared/foldText";
import type { Product } from "@shared/sell/types";
import { products } from "../mocks/products";
import { searchProducts, type SearchOrder } from "./searchProducts";

const [any] = products as [Product];
export const product = (name: string, more: Partial<Product> = {}): Product => ({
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
export const counted = (name: string, stock: number): Product => product(name, { stock, isCounted: true });
export const soldInOrder = (...ids: string[]): SearchOrder["ranks"] =>
  new Map(ids.map((id, index) => [id, index]));

export const search = (typed: string, list: Product[], order: Partial<SearchOrder> = {}): string[] =>
  searchProducts(list, foldText(typed).split(/\s+/).filter(Boolean), { ranks: new Map(), ...order }).map(
    ({ id }) => id,
  );

import { createContext } from "preact";
import type { ProductStore } from "./createProduct";
import type { ProductActions } from "./productActions";

export type ProductState = ProductStore & ProductActions;

// The product on screen, for every piece of its screen (read it with useProduct).
export const ProductContext = createContext<ProductState | null>(null);

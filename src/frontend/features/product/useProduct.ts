import { useContext } from "preact/hooks";
import { ProductContext, type ProductState } from "./ProductContext";

export const useProduct = (): ProductState => useContext(ProductContext) as ProductState;

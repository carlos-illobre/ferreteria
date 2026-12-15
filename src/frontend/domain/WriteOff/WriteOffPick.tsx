// CU-08 CU-11 RF-IN-08
import type { JSX } from "preact";
import type { Product } from "@shared/sell/types";
import { ProductFinder } from "../ProductFinder/ProductFinder";
import { WriteOffProduct } from "./WriteOffProduct";

export interface WriteOffPickProps {
  product: Product | undefined;
  // Where to look for it when it comes with nothing scanned (Inventario).
  products: Product[];
  onPick: (product: Product) => void;
}

// The product to write off; opened with none, it is searched for first.
export const WriteOffPick = ({ product, products, onPick }: WriteOffPickProps): JSX.Element =>
  product ? (
    <WriteOffProduct product={product} />
  ) : (
    <ProductFinder products={products} placeholder="Buscá el producto" isInline onPick={onPick} />
  );

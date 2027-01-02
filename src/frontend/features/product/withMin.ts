// CU-07 RF-VE-18: the product with its minimum, which its page keeps apart: what it brings cannot change without asking for it.
import type { ProductFile } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";

export const withMin = ({ product, minStock }: Pick<ProductFile, "product" | "minStock">): Product =>
  minStock === null ? product : { ...product, minStock };

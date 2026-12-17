// CU-06 CU-07 CU-08: a product's own screen against the backend (ADR-0028); mocks/api.ts has the same exports. What
// it saves goes through domain/ProductEdits.
import { http } from "@lib/http/http";
import type { ProductScreenData } from "@shared/product/types";
import type { ProductData } from "./productData";

// null when there is no such product.
export const getProductData = async (id: string): Promise<ProductData | null> => {
  const data = await http.get<ProductScreenData | null>(`/api/product/file?id=${encodeURIComponent(id)}`);
  return data && { file: data.file, settings: { markups: data.markups } };
};

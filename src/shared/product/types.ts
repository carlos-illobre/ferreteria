// What a product's own screen exchanges with the backend (CU-06, CU-07, CU-08; P-03).
import type { InferOutput } from "valibot";
import type { ProductFile } from "../catalog/types";
import type { markupSchema, saleUnitSchema, stockPlaceSchema, writeOffSchema } from "./schemas";

export type SaveStockPlace = InferOutput<typeof stockPlaceSchema>;
export type SaveWriteOff = InferOutput<typeof writeOffSchema>;
export type SaveMarkup = InferOutput<typeof markupSchema>;
export type SaveSaleUnit = InferOutput<typeof saleUnitSchema>;

// GET /api/product/file: all that is known of the product and the markups offered (RF-PR-02).
export interface ProductScreenData {
  file: ProductFile;
  markups: number[];
}

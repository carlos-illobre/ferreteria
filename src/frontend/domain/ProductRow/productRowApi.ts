// RF-LP-23 RF-LP-24: «En la planilla de ERPA · fila 214» and «Está mal», from a product's detail (@shared/lists/productRowTypes). Mocks mode
// puts mocks/productRowApi.ts in its place.
import { http } from "@lib/http/http";
import type { PriceDoubt, ProductRow, ReportPrice, SettlePrice } from "@shared/lists/productRowTypes";

export const getProductRow = (productId: string): Promise<ProductRow> =>
  http.get(`/api/lists/productRow/${encodeURIComponent(productId)}`);

export const reportPrice = (report: ReportPrice, key: string): Promise<PriceDoubt> =>
  http.post("/api/lists/priceDoubt", report, key);

export const settlePrice = (settled: SettlePrice, key: string): Promise<ProductRow> =>
  http.post("/api/lists/settleDoubt", settled, key);

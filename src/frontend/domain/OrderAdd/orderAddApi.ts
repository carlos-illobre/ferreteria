// CU-12 RF-LP-15: a product to its supplier's draft order, against Pedidos' request (ADR-0028). Mocks mode puts
// mocks/orderAddApi.ts in its place.
import { http } from "@lib/http/http";

export const saveToOrder = (productId: string, key: string): Promise<unknown> =>
  http.post("/api/orders/add", { productId }, key);

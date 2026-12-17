// CU-12 RF-CO-01 RF-CO-05 RF-CO-06 RF-LP-15 RF-LP-16 RF-IN-07: Pedidos and an order against the backend (ADR-0028);
// mocks/api.ts has the same exports. The products an order adds are the device's catalog (ADR-0029).
import { http } from "@lib/http/http";
import type { Order, OrderScreenData, OrderStatus, OrdersData, SaveDraft } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";
import type { LoadedOrder } from "./loadedOrder";

export const getOrdersData = (): Promise<OrdersData> => http.get("/api/orders/orders");

// null when there is no such order. The linked phone comes with the sign-in by QR and its presence (CU-01, V2):
// until then, none.
export const getOrder = async (id: string): Promise<LoadedOrder | null> => {
  const data = await http.get<OrderScreenData | null>(`/api/orders/order/${encodeURIComponent(id)}`);
  return data && { ...data, phoneOwner: null };
};

// CU-12: the supplier's draft if it has one; else a new one, with the discount of its last order (RF-CO-05).
export const saveNewOrder = (supplier: string): Promise<Order> => http.post("/api/orders/new", { supplier });

// What a draft holds now: each change, and its «Deshacer» (ADR-0027 §2).
export const saveDraft = (order: Order): Promise<Order> => {
  const lines = order.lines.flatMap(({ productId, quantity, discount }) =>
    productId === null ? [] : [{ productId, quantity, discount }],
  );
  const draft: SaveDraft = {
    orderId: order.id,
    discount: order.discount,
    expectedOn: order.expectedOn,
    lines,
  };
  return http.post("/api/orders/draft", draft);
};

// RF-CO-01: an internal record; the supplier gets the order as always.
export const saveSent = (orderId: string, expectedOn: string | null): Promise<Order> =>
  http.post("/api/orders/send", { orderId, expectedOn });

// RF-CO-06: cancelled, or the state before it (and before sending it) with «Deshacer».
export const saveStatus = (orderId: string, from: OrderStatus, to: OrderStatus): Promise<Order> =>
  http.post("/api/orders/status", { orderId, from, to });

// The «Deshacer» of a draft just started from «Para pedir».
export const deleteOrder = async (orderId: string): Promise<void> => {
  await http.post("/api/orders/delete", { orderId });
};

// RF-VE-10: a code scanned stays with the product (Productos' request, CU-06); null takes it away («Deshacer»).
export const saveProductBarcode = (product: Product): Promise<unknown> =>
  http.post("/api/catalog/barcode", { productId: product.id, barcode: product.barcode });

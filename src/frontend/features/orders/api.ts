// CU-12 RF-CO-01 RF-CO-05 RF-CO-06 RF-LP-15 RF-LP-16 RF-IN-07: Pedidos and an order against the backend (ADR-0028);
// mocks/api.ts has the same exports. The products an order adds are the device's catalog (ADR-0029).
import { http } from "@lib/http/http";
import type {
  AwaitingOrders,
  CorrectDiscounts,
  Order,
  OrderScreenData,
  SaveStatus,
  OrdersData,
  SaveDraft,
} from "@shared/orders/types";

export const getOrdersData = (): Promise<OrdersData> => http.get("/api/orders/orders");

// RF-CO-06: how many orders wait for their goods, for the menu's badge.
export const getAwaitingOrderCount = async (): Promise<number> =>
  (await http.get<AwaitingOrders>("/api/orders/awaiting")).awaiting;

// null when there is no such order.
export const getOrder = (id: string): Promise<OrderScreenData | null> =>
  http.get(`/api/orders/order/${encodeURIComponent(id)}`);

// CU-12: the supplier's draft if it has one; else a new one, with the discount of its last order (RF-CO-05).
export const saveNewOrder = (supplier: string, key: string): Promise<Order> =>
  http.post("/api/orders/new", { supplier }, key);

// What a draft holds now: each change, and its «Deshacer» (ADR-0027 §2).
export const saveDraft = (order: Order): Promise<Order> => {
  const lines = order.lines.flatMap(({ productId, quantity, discount, discounts }) =>
    productId === null ? [] : [{ productId, quantity, discount, discounts }],
  );
  const draft: SaveDraft = {
    orderId: order.id,
    discount: order.discount,
    discounts: order.discounts,
    expectedOn: order.expectedOn,
    lines,
  };
  return http.post("/api/orders/draft", draft);
};

// RF-CO-01: an internal record; the supplier gets the order as always.
export const saveSent = (orderId: string, expectedOn: string | null, key: string): Promise<Order> =>
  http.post("/api/orders/send", { orderId, expectedOn }, key);

// RF-CO-05: an order already sent, with its discounts as they are now.
export const saveDiscounts = ({ id, discounts, lines }: Order): Promise<Order> => {
  const given: CorrectDiscounts = {
    orderId: id,
    discounts,
    lines: lines.flatMap((line) =>
      line.productId === null ? [] : [{ productId: line.productId, discounts: line.discounts }],
    ),
  };
  return http.post("/api/orders/discounts", given);
};

// RF-CO-06: cancelled, or the state before it (and before sending it) with «Deshacer».
export const saveStatus = (sent: SaveStatus, key: string): Promise<Order> =>
  http.post("/api/orders/status", sent, key);

// The «Deshacer» of a draft just started from «Para pedir».
export const deleteOrder = async (orderId: string, key: string): Promise<void> => {
  await http.post("/api/orders/delete", { orderId }, key);
};

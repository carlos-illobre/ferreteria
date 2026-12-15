import type { Order, OrderLine } from "@shared/orders/types";
import { saveOrder } from "./api";
import type { OrderStore } from "./createOrder";

// Changes are saved at once (the mock backend keeps them while the app is open).
export const keepOrder = (store: OrderStore, order: Order): void => {
  store.order.value = order;
  void saveOrder(order);
};

export const keepLines = (store: OrderStore, lines: OrderLine[]): void =>
  keepOrder(store, { ...store.order.value, lines });

import type { Order, OrderLine } from "@shared/orders/types";
import { saveOrder } from "./api";
import type { ShownOrder } from "./createOrder";

// Changes are saved at once (the mock backend keeps them while the app is open).
export const keepOrder = (store: ShownOrder, order: Order): void => {
  store.order.value = order;
  void saveOrder(order);
};

export const keepLines = (store: ShownOrder, lines: OrderLine[]): void =>
  keepOrder(store, { ...store.order.value, lines });

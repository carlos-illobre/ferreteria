// CU-12
// Each change shows at once and is saved.
import type { Order, OrderLine } from "@shared/orders/types";
import type { ShownOrder } from "./createOrder";
import { saveChange } from "./saveChange";

export const keepOrder = (store: ShownOrder, order: Order): void => {
  void saveChange(store.order.value, order);
  store.order.value = order;
};

export const keepLines = (store: ShownOrder, lines: OrderLine[]): void =>
  keepOrder(store, { ...store.order.value, lines });

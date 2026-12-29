// CU-12 RF-CO-06: what is done on Pedidos: the filter, cancelling and opening an order.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { saveWithUndo } from "@modules/ui-kit/client/ui/Toast/saveWithUndo";
import { replaceById } from "@shared/arrays/replaceById";
import type { Order } from "@shared/orders/types";
import { saveNewOrder } from "./api";
import type { Orders } from "./createOrders";
import { orderSaveTexts } from "./orderSaveTexts";
import type { OrdersFilter } from "./ordersFilters";
import { saveChange } from "./saveChange";
import { suggestedOnOpen } from "./suggestedOnOpen";

export interface OrdersActions {
  pickFilter: (filter: OrdersFilter) => void;
  // RF-CO-06: it is no longer awaited; with «Deshacer».
  cancel: (order: Order) => void;
  open: (order: Order) => void;
  // CU-12: the supplier's draft if it has one; else a new one (with its suggested products: «Armar»).
  openFor: (supplier: string, withSuggested: boolean) => void;
}

type Navigate = (path: string) => void;

// Shown at once and saved, as a change from the order the list has.
export const replaceOrder = (orders: Orders, order: Order): void => {
  orders.orders.value = replaceById(orders.orders.value, order.id, (before) => {
    void saveChange(before, order);
    return order;
  });
};

export const ordersActions = (orders: Orders, navigate: Navigate): OrdersActions => {
  const open: OrdersActions["open"] = (order) => navigate(`/order/${order.id}`);
  return {
    pickFilter: (filter) => (orders.filter.value = filter),
    cancel: (order) =>
      void saveWithUndo({
        save: (each: Order) => replaceOrder(orders, each),
        before: order,
        after: { ...order, status: "cancelled", cancelledOn: orders.settings.today },
        text: `Se canceló el pedido ${order.id}`,
      }),
    open,
    openFor: (supplier, withSuggested) => {
      const draft = orders.orders.value.find((each) => each.supplier === supplier && each.status === "draft");
      // S5 UI-6 RF-GE-02: an order that could not be started says so, and «Reintentar» starts it and opens it.
      const start = async (key: string): Promise<void> => {
        const order = draft ?? (await saveNewOrder(supplier, key));
        if (withSuggested) suggestedOnOpen.ask(order.id);
        open(order);
      };
      void saveOrRetry(start, orderSaveTexts);
    },
  };
};

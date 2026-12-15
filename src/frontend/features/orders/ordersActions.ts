import { saveWithUndo } from "@lib/ui/index";
import { replaceById } from "@shared/arrays/replaceById";
import type { Order } from "@shared/orders/types";
import { saveNewOrder, saveOrder } from "./api";
import type { Orders } from "./createOrders";
import type { OrdersFilter } from "./ordersFilters";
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

export const replaceOrder = (orders: Orders, order: Order): void => {
  void saveOrder(order);
  orders.orders.value = replaceById(orders.orders.value, order.id, () => order);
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
      void (draft ? Promise.resolve(draft) : saveNewOrder(supplier)).then((order) => {
        if (withSuggested) suggestedOnOpen.ask(order.id);
        open(order);
      });
    },
  };
};

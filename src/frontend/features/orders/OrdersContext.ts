import { createContext } from "preact";
import type { Orders } from "./createOrders";
import type { OrdersActions } from "./ordersActions";

export type OrdersStore = Orders & OrdersActions;

// The orders and their filter, for every piece of Pedidos (read it with useOrders).
export const OrdersContext = createContext<OrdersStore | null>(null);

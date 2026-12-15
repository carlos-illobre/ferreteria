import { useStore } from "@lib/store/useStore";
import { OrdersContext, type OrdersStore } from "./OrdersContext";

export const useOrders = (): OrdersStore => useStore(OrdersContext);

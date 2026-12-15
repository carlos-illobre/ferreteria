import { useContext } from "preact/hooks";
import { OrdersContext, type OrdersStore } from "./OrdersContext";

export const useOrders = (): OrdersStore => useContext(OrdersContext) as OrdersStore;

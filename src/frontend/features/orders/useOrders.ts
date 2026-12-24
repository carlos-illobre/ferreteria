// CU-12: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { OrdersContext, type OrdersStore } from "./OrdersContext";

export const useOrders = (): OrdersStore => useStore(OrdersContext);

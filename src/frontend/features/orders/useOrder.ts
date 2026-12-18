// CU-12: the screen's store, read by any of its pieces.
import { useStore } from "@lib/store/useStore";
import { OrderContext, type OrderStore } from "./OrderContext";

export const useOrder = (): OrderStore => useStore(OrderContext);

import { useStore } from "@lib/store/useStore";
import { OrderContext, type OrderStore } from "./OrderContext";

export const useOrder = (): OrderStore => useStore(OrderContext);

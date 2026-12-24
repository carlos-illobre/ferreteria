// CU-12: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { OrderContext, type OrderStore } from "./OrderContext";

export const useOrder = (): OrderStore => useStore(OrderContext);

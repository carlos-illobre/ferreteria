import { createContext } from "preact";
import type { OrderStore } from "./createOrder";
import type { OrderActions } from "./orderActions";
import type { StatusActions } from "./statusActions";

export type OrderState = OrderStore & OrderActions & StatusActions;

// The order open, for every piece of its screen (read it with useOrder).
export const OrderContext = createContext<OrderState | null>(null);

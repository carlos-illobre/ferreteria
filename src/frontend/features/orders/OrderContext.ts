// CU-12
// The order open, for every piece of its screen (read it with useOrder).
import { createContext } from "preact";
import type { ShownOrder } from "./createOrder";
import type { OrderActions } from "./orderActions";
import type { StatusActions } from "./statusActions";

export type OrderStore = ShownOrder & OrderActions & StatusActions;

export const OrderContext = createContext<OrderStore | null>(null);

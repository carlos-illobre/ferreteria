import { useContext } from "preact/hooks";
import { OrderContext, type OrderState } from "./OrderContext";

export const useOrder = (): OrderState => useContext(OrderContext) as OrderState;

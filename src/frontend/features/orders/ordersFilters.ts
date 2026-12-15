import type { Order } from "@shared/orders/types";

export type OrdersFilter = "open" | "late" | "received" | "cancelled";

export interface OrdersFilterOption {
  value: OrdersFilter;
  label: string;
  tone: "neutral" | "error";
  matches: (order: Order, isLate: boolean) => boolean;
}

const isClosed = ({ status }: Order): boolean => status === "received" || status === "cancelled";

// The filters of the list (docs/ux/maqueta orders.html FIL); late ones are in red.
export const ordersFilters: OrdersFilterOption[] = [
  { value: "open", label: "Abiertos", tone: "neutral", matches: (order) => !isClosed(order) },
  { value: "late", label: "Atrasados", tone: "error", matches: (_, isLate) => isLate },
  { value: "received", label: "Recibidos", tone: "neutral", matches: ({ status }) => status === "received" },
  {
    value: "cancelled",
    label: "Cancelados",
    tone: "neutral",
    matches: ({ status }) => status === "cancelled",
  },
];

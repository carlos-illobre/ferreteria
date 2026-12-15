import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { isOrderLate } from "@shared/orders/isOrderLate";
import { orderTotals, type OrderTotals } from "@shared/orders/orderTotals";
import type { Order, SuggestedProduct } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";
import type { OrdersSettings } from "./api";

export interface OrderData {
  order: Order;
  suggestions: SuggestedProduct[];
  // What the finder offers: the supplier's list, the ones on offer first (RF-LP-16).
  products: Product[];
  settings: OrdersSettings;
}

// The order on the screen (`Order` is the data it exchanges with the backend).
export interface ShownOrder {
  settings: OrdersSettings;
  products: Signal<Product[]>;
  order: Signal<Order>;
  suggestions: Signal<SuggestedProduct[]>;
  // CU-12: only a draft is changed; once sent it is read.
  isDraft: ReadonlySignal<boolean>;
  isLate: ReadonlySignal<boolean>;
  totals: ReadonlySignal<OrderTotals>;
  isScanning: Signal<boolean>;
  isSending: Signal<boolean>;
  // What opened the calendar of the expected day.
  calendarAnchor: Signal<HTMLElement | null>;
  // The line open in its sheet on the phone (by its key).
  sheetLine: Signal<string | null>;
}

export const createOrder = (data: OrderData): ShownOrder => {
  const order = signal(data.order);
  return {
    settings: data.settings,
    products: signal(data.products),
    order,
    suggestions: signal(data.suggestions),
    isDraft: computed(() => order.value.status === "draft"),
    isLate: computed(() => isOrderLate(order.value, data.settings.today, data.settings.lateDays)),
    totals: computed(() => orderTotals(order.value)),
    isScanning: signal(false),
    isSending: signal(false),
    calendarAnchor: signal(null),
    sheetLine: signal(null),
  };
};

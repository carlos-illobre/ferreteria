// CU-12: the store of an order: its lines, discount and dates while it is put together.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { isOrderLate } from "@shared/orders/isOrderLate";
import { orderTotals, type OrderTotals } from "@shared/orders/orderTotals";
import type { Offer, Order, OrderScreenData, OrdersSettings, SuggestedProduct } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";

export interface OrderData extends OrderScreenData {
  // The device's catalog (ADR-0029): an edit shows at once, and the next sync brings the server's row.
  products: Signal<Product[]>;
}

// The order on the screen (`Order` is the data it exchanges with the backend).
export interface ShownOrder {
  settings: OrdersSettings;
  products: Signal<Product[]>;
  // What the finder and the camera offer: the supplier's list, the ones on offer first (RF-LP-16).
  supplierProducts: ReadonlySignal<Product[]>;
  // RF-LP-16: the offers of the supplier's list, by product.
  offers: Record<string, Offer>;
  order: Signal<Order>;
  suggestions: Signal<SuggestedProduct[]>;
  // CU-12: only a draft is changed; once sent it is read.
  isDraft: ReadonlySignal<boolean>;
  isLate: ReadonlySignal<boolean>;
  totals: ReadonlySignal<OrderTotals>;
  isScanning: Signal<boolean>;
  isSending: Signal<boolean>;
  // The last product added one by one, also when it was there and there is one more of it; null: the last line.
  latestId: Signal<string | null>;
  // What opened the calendar of the expected day.
  calendarAnchor: Signal<HTMLElement | null>;
  // The line open in its sheet on the phone (by its key).
  sheetLine: Signal<string | null>;
}

// RF-LP-16, CU-06: what an order to the supplier can add; the ones on offer first, no discontinued ones.
const supplierProductsOf = (data: OrderData): ReadonlySignal<Product[]> =>
  computed(() =>
    data.products.value
      .filter((product) => product.supplier === data.order.supplier && !product.isDiscontinued)
      .sort((a, b) => Number(b.id in data.offers) - Number(a.id in data.offers)),
  );

export const createOrder = (data: OrderData): ShownOrder => {
  const order = signal(data.order);
  return {
    settings: data.settings,
    products: data.products,
    supplierProducts: supplierProductsOf(data),
    offers: data.offers,
    order,
    suggestions: signal(data.suggestions),
    isDraft: computed(() => order.value.status === "draft"),
    isLate: computed(() => isOrderLate(order.value, data.settings.today, data.settings.lateDays)),
    totals: computed(() => orderTotals(order.value)),
    isScanning: signal(false),
    isSending: signal(false),
    latestId: signal<string | null>(null),
    calendarAnchor: signal(null),
    sheetLine: signal(null),
  };
};

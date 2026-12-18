// CU-12: the store of Pedidos: the orders, their filter and the summary at a glance.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { sumBy } from "@shared/arrays/sumBy";
import { isOrderLate } from "@shared/orders/isOrderLate";
import { orderTotals } from "@shared/orders/orderTotals";
import type { Order, OrdersSettings, SupplierSuggestions } from "@shared/orders/types";
import { createBoard, type OrderBoard } from "./createBoard";
import { isAwaited } from "./orderLook";
import { ordersFilters, type OrdersFilter, type OrdersFilterOption } from "./ordersFilters";

export interface OrderRow {
  order: Order;
  isLate: boolean;
  net: number;
  lines: number;
}

export interface OrdersSummary {
  late: number;
  onTheWay: number;
  drafts: number;
  // RF-CO-01: what is on its way, sent and not yet all received.
  toReceive: number;
}

export interface Orders {
  settings: OrdersSettings;
  orders: Signal<Order[]>;
  suggestions: Signal<SupplierSuggestions[]>;
  filter: Signal<OrdersFilter>;
  // The button whose supplier list is open (a new order).
  pickerAnchor: Signal<HTMLElement | null>;
  rows: ReadonlySignal<OrderRow[]>;
  shown: ReadonlySignal<OrderRow[]>;
  summary: ReadonlySignal<OrdersSummary>;
  board: OrderBoard;
}

// A sent order keeps the total it was sent with; a draft adds its lines.
const rowOf = (order: Order, settings: OrdersSettings): OrderRow => {
  const totals = order.sentTotal ?? orderTotals(order);
  return { order, isLate: isOrderLate(order, settings.today, settings.lateDays), ...totals };
};

const summaryOf = (rows: OrderRow[]): OrdersSummary => {
  const count = (matches: (row: OrderRow) => boolean): number => rows.filter(matches).length;
  return {
    late: count(({ isLate }) => isLate),
    onTheWay: count(({ order }) => order.status === "sent"),
    drafts: count(({ order }) => order.status === "draft"),
    toReceive: sumBy(
      rows.filter(({ order }) => isAwaited(order.status)),
      ({ net }) => net,
    ),
  };
};

export const createOrders = (
  settings: OrdersSettings,
  orders: Order[],
  suggestions: SupplierSuggestions[],
): Orders => {
  const list = signal(orders);
  const filter = signal<OrdersFilter>("open");
  const rows = computed(() => list.value.map((order) => rowOf(order, settings)));
  const shown = computed(() => {
    const option = ordersFilters.find(({ value }) => value === filter.value) as OrdersFilterOption;
    return rows.value.filter(({ order, isLate }) => option.matches(order, isLate));
  });
  const groups = signal(suggestions);
  return {
    settings,
    orders: list,
    suggestions: groups,
    filter,
    pickerAnchor: signal(null),
    rows,
    shown,
    summary: computed(() => summaryOf(rows.value)),
    board: createBoard(groups, rows),
  };
};

// CU-10: the store of Ventas del día y caja: the day, the filters and the window open.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import type { DaySale, SalesData, SalesDay, Seller } from "@shared/sales/types";
import { daySellers } from "./daySellers";
import { filterSales, type SaleFilter } from "./saleFilters";

// What a sale's reason window does: void all of it or return some products (RF-VE-08).
export type ReasonKind = "void" | "return";

// RF-VE-08: a reason window that opens again as it was left, since what is given back changed before it was sent.
export interface Picked {
  reason: string;
  other: string;
  back: number[];
  // Whether its money was given back (asksMoneyBack), as the row answers it; "": nobody said.
  isMoneyBack: string;
  // Its notice goes away once the window is seen.
  onSeen: () => void;
}

// The windows the screen opens; one at a time.
export type SalesLayer =
  | { kind: "sale"; saleId: string }
  | { kind: ReasonKind; saleId: string; picked?: Picked }
  | { kind: "open" | "change" | "close" | "paper" };

export interface Sales {
  data: SalesData;
  day: Signal<SalesDay>;
  filter: Signal<SaleFilter>;
  // RF-VE-20: who sold that day, when more than one did; the one chosen (null: everybody) and the day's sales of theirs.
  sellers: ReadonlySignal<Seller[]>;
  sellerId: Signal<string | null>;
  seller: ReadonlySignal<Seller | null>;
  sold: ReadonlySignal<DaySale[]>;
  layer: Signal<SalesLayer | null>;
  // The button that opened «Ver otro día» (the calendar opens next to it).
  dayAnchor: Signal<HTMLElement | null>;
  shown: ReadonlySignal<DaySale[]>;
  // The list is drawn anew (its rows replay their entrance) when a filter or the day changes.
  listKey: ReadonlySignal<string>;
}

export const createSales = (data: SalesData): Sales => {
  aiSpend.value = data.spend;
  const day = signal(data.day);
  const filter = signal<SaleFilter>("all");
  const sellerId = signal<string | null>(null);
  const sellers = computed(() => daySellers(day.value.sales));
  const seller = computed(() => sellers.value.find(({ id }) => id === sellerId.value) ?? null);
  const sold = computed(() => {
    const { sales } = day.value;
    return seller.value ? sales.filter((sale) => sale.seller?.id === seller.value?.id) : sales;
  });
  return {
    data,
    day,
    filter,
    ...{ sellers, sellerId, seller, sold },
    layer: signal(null),
    dayAnchor: signal(null),
    shown: computed(() => filterSales(sold.value, filter.value)),
    listKey: computed(() => [day.value.date, filter.value, seller.value?.id ?? []].flat().join("|")),
  };
};

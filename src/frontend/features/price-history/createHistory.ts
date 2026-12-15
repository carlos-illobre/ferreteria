import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { foldText } from "@domain/ProductFinder/foldText";
import { priceChangeKind, type PriceChangeKind } from "@shared/lists/priceChangeKind";
import type { PriceChange, PriceImport } from "@shared/lists/types";
import type { HistoryData } from "./api";

export interface History {
  data: HistoryData;
  // null: all of them.
  supplier: Signal<string | null>;
  openId: Signal<string | null>;
  kind: Signal<PriceChangeKind>;
  query: Signal<string>;
  // The supplier button whose list is open.
  supplierAnchor: Signal<HTMLElement | null>;
  shown: ReadonlySignal<PriceImport[]>;
  open: ReadonlySignal<PriceImport | undefined>;
  // The import of the same supplier before the open one.
  previous: ReadonlySignal<PriceImport | undefined>;
  rows: ReadonlySignal<PriceChange[]>;
}

// Accents and case aside, every typed word in the name or code.
const matches = (change: PriceChange, words: string[]): boolean =>
  words.every((word) => foldText(`${change.name} ${change.code}`).includes(word));

// Opened from Planillas (?imp=e11), that import; otherwise the newest one.
const firstOpen = (data: HistoryData, wanted: string | null): string | null =>
  (data.imports.find(({ id }) => id === wanted) ?? data.imports[0])?.id ?? null;

export const createHistory = (data: HistoryData, wanted: string | null): History => {
  const supplier = signal<string | null>(null);
  const openId = signal(firstOpen(data, wanted));
  const kind = signal<PriceChangeKind>("up");
  const query = signal("");
  const shown = computed(() =>
    data.imports.filter((each) => !supplier.value || each.supplier === supplier.value),
  );
  const open = computed(() => data.imports.find(({ id }) => id === openId.value));
  const previous = computed(() => {
    const index = data.imports.findIndex(({ id }) => id === openId.value);
    return data.imports.slice(index + 1).find((each) => each.supplier === open.value?.supplier);
  });
  const rows = computed(() => {
    const words = foldText(query.value).split(/\s+/).filter(Boolean);
    return (data.changes[openId.value ?? ""] ?? []).filter(
      (change) => priceChangeKind(change) === kind.value && matches(change, words),
    );
  });
  return { data, supplier, openId, kind, query, supplierAnchor: signal(null), shown, open, previous, rows };
};

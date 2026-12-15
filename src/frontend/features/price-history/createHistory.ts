import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { hasWords } from "@lib/format/hasWords";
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
  shown: ReadonlySignal<PriceImport[]>;
  open: ReadonlySignal<PriceImport | undefined>;
  // The import of the same supplier before the open one.
  previous: ReadonlySignal<PriceImport | undefined>;
  rows: ReadonlySignal<PriceChange[]>;
}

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
  // Accents and case aside, every typed word in the name or code.
  const rows = computed(() =>
    (data.changes[openId.value ?? ""] ?? []).filter(
      (change) =>
        priceChangeKind(change) === kind.value && hasWords(`${change.name} ${change.code}`, query.value),
    ),
  );
  return { data, supplier, openId, kind, query, shown, open, previous, rows };
};

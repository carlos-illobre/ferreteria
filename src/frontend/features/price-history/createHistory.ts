// CU-04 RF-LP-07 P-12b: the store of Historial de precios: the imports, the one open, its filter and search, and the
// changes of each import loaded (the screen shows only the first ones; a search finds any other).
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { hasWords } from "@modules/es-ar/shared/hasWords";
import { priceChangeKind, type PriceChangeKind } from "@shared/lists/priceChangeKind";
import type { PriceChange, PriceImport } from "@shared/lists/types";
import type { HistoryData } from "@shared/price-history/types";

export interface History {
  data: HistoryData;
  // Each import's changes once loaded, the biggest first.
  changes: Signal<Record<string, PriceChange[]>>;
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

// An import changes thousands of prices: the table shows up to this many.
export const shownChanges = 100;

// Opened from Planillas (?imp=e11), that import; otherwise the newest one.
const firstOpen = (data: HistoryData, wanted: string | null): string | null =>
  (data.imports.find(({ id }) => id === wanted) ?? data.imports[0])?.id ?? null;

export const createHistory = (data: HistoryData, wanted: string | null): History => {
  const changes = signal(data.changes);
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
    (changes.value[openId.value ?? ""] ?? [])
      .filter(
        (change) =>
          priceChangeKind(change) === kind.value && hasWords(`${change.name} ${change.code}`, query.value),
      )
      .slice(0, shownChanges),
  );
  return { data, changes, supplier, openId, kind, query, shown, open, previous, rows };
};

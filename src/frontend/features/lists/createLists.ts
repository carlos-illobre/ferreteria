// CU-04 P-12: the store of Planillas: the lists, the past imports and the last one's summary as the backend sends
// them, what the side card shows, the sheets on their way and the import going on.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { sumBy } from "@shared/arrays/sumBy";
import type { ImportSummary, ListsData, PriceImport, SupplierList } from "@shared/lists/types";
import type { SheetPath, UnfinishedSheet } from "@shared/lists/sheetPathTypes";

// What the side card shows: the last import, the sheet being processed (RF-LP-02), a supplier's first list or nothing yet.
export type ListsSide = "summary" | "received" | "first" | "empty";

// What a window of Planillas asks or says: the sheet in force again (RF-LP-20), one older than it, or the VAT of a list (RF-LP-06).
export type ListsWindow =
  | { kind: "same"; list: SupplierList; inForce: { by: string | null; on: string } }
  | { kind: "older"; path: SheetPath }
  | { kind: "vat"; list: SupplierList };

export interface Lists {
  lists: Signal<SupplierList[]>;
  // The ones that are not in «Sin terminar».
  inTable: ReadonlySignal<SupplierList[]>;
  pastImports: Signal<PriceImport[]>;
  lastImport: Signal<ImportSummary | null>;
  // How many products the lists in force have, all together.
  productCount: ReadonlySignal<number>;
  side: Signal<ListsSide>;
  // RF-LP-21: «Sin terminar».
  unfinished: Signal<UnfinishedSheet[]>;
  window: Signal<ListsWindow | null>;
  // What its window is sending to the server.
  isSending: Signal<boolean>;
  // Steps of the import done (0 to 4); null while nothing is being imported.
  importStep: Signal<number | null>;
  // The import window is open (it can go on in the background).
  isImportShown: Signal<boolean>;
  // The file being imported and, once read, how many products it has (0 until then).
  importing: Signal<{ file: string; productCount: number }>;
}

export const isWorking = ({ step }: UnfinishedSheet): boolean => step === "queued" || step === "processing";

// A sheet being processed (RF-LP-02), nothing imported yet, the supplier's first list (nothing to compare with) or what the last one changed.
export const sideOf = ({ unfinished, lastImport }: ListsData): ListsSide => {
  if (unfinished.some(isWorking)) return "received";
  if (!lastImport) return "empty";
  return lastImport.averageChange === null ? "first" : "summary";
};

export const createLists = (data: ListsData): Lists => {
  const lists = signal(data.lists);
  const unfinished = signal(data.unfinished);
  return {
    lists,
    inTable: computed(() => {
      const ids = new Set<string | undefined>(unfinished.value.map(({ sheetId }) => sheetId));
      return lists.value.filter(({ sheetId }) => !ids.has(sheetId));
    }),
    pastImports: signal(data.pastImports),
    lastImport: signal(data.lastImport),
    productCount: computed(() => sumBy(lists.value, (list) => list.productCount)),
    side: signal(sideOf(data)),
    unfinished,
    window: signal(null),
    isSending: signal(false),
    importStep: signal(null),
    isImportShown: signal(false),
    importing: signal({ file: "", productCount: 0 }),
  };
};

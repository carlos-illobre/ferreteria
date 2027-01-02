// CU-04 P-12: the store of Planillas: the lists, the past imports and the last one's summary as the backend sends
// them, what the side card shows, the VAT question and the import going on.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { sumBy } from "@shared/arrays/sumBy";
import type { ImportSummary, ListsData, PriceImport, SupplierList, VatQuestion } from "@shared/lists/types";

// What the side card shows: the last import, the VAT question, a sheet that waits for someone to be sure (RF-LP-20), a supplier's first list or nothing yet.
export type ListsSide = "summary" | "vat" | "wait" | "first" | "empty";

export interface Lists {
  lists: Signal<SupplierList[]>;
  pastImports: Signal<PriceImport[]>;
  lastImport: Signal<ImportSummary | null>;
  // How many products the lists in force have, all together.
  productCount: ReadonlySignal<number>;
  side: Signal<ListsSide>;
  // The question an import waits for (CU-04 step 3), and the answer marked in it.
  vatQuestion: Signal<VatQuestion | null>;
  hasVat: Signal<boolean>;
  // RF-LP-20: the sheet read with doubts that the side card asks about; null: none.
  waiting: ReadonlySignal<SupplierList | null>;
  // Steps of the import done (0 to 4); null while nothing is being imported.
  importStep: Signal<number | null>;
  // The import window is open (it can go on in the background).
  isImportShown: Signal<boolean>;
  // The file being imported and, once read, how many products it has (0 until then).
  importing: Signal<{ file: string; productCount: number }>;
}

// A waiting sheet's VAT question (RF-LP-06) or its doubts (RF-LP-20), nothing imported yet, the supplier's first list (nothing to compare
// with) or what the last one changed.
export const sideOf = ({ lists, lastImport, vatQuestion }: ListsData): ListsSide => {
  if (vatQuestion) return "vat";
  if (lists.some(({ wait }) => wait)) return "wait";
  if (!lastImport) return "empty";
  return lastImport.averageChange === null ? "first" : "summary";
};

export const createLists = (data: ListsData): Lists => {
  const lists = signal(data.lists);
  return {
    lists,
    pastImports: signal(data.pastImports),
    lastImport: signal(data.lastImport),
    productCount: computed(() => sumBy(lists.value, (list) => list.productCount)),
    side: signal(sideOf(data)),
    vatQuestion: signal(data.vatQuestion),
    hasVat: signal(data.vatQuestion?.previousHasVat ?? false),
    waiting: computed(() => lists.value.find(({ wait }) => wait) ?? null),
    importStep: signal(null),
    isImportShown: signal(false),
    importing: signal({ file: "", productCount: 0 }),
  };
};

import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { sumBy } from "@shared/arrays/sumBy";
import type { SupplierList } from "@shared/lists/types";
import type { ListsData, ListsSide } from "./api";

export interface Lists {
  data: ListsData;
  lists: Signal<SupplierList[]>;
  // How many products the lists in force have, all together.
  productCount: ReadonlySignal<number>;
  side: Signal<ListsSide>;
  // The answer marked in the VAT question.
  hasVat: Signal<boolean>;
  // Steps of the import done (0 to 4); null while nothing is being imported.
  importStep: Signal<number | null>;
  // The import window is open (it can go on in the background).
  isImportShown: Signal<boolean>;
}

export const createLists = (data: ListsData): Lists => {
  const lists = signal(data.lists);
  return {
    data,
    lists,
    productCount: computed(() => sumBy(lists.value, (list) => list.productCount)),
    side: signal(data.side),
    hasVat: signal(data.vatQuestion.previousHasVat),
    importStep: signal(null),
    isImportShown: signal(false),
  };
};

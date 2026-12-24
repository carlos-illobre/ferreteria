// P-21 RF-AU-19: the list of Actividad, its filters and the entry open.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { createSelection, type Selection } from "@modules/ui-kit/client/store/createSelection";
import type { ActivityChoices, ActivityFilters, ActivityItem, ActivityPage } from "@shared/audit/types";

export const noActivityFilters: ActivityFilters = {
  doneBy: null,
  doneTo: null,
  type: null,
  group: null,
  dates: "all",
  outcome: "all",
};

export interface Activity extends Selection<ActivityItem> {
  items: Signal<readonly ActivityItem[]>;
  hasMore: Signal<boolean>;
  filters: Signal<ActivityFilters>;
  choices: ActivityChoices;
  // A new page is on its way (filtering, «Ver más»).
  isLoading: Signal<boolean>;
  // How many filters are set, but the result (it has its own control): the phone's «Filtros» says it.
  setCount: ReadonlySignal<number>;
}

export const createActivity = (page: ActivityPage, choices: ActivityChoices): Activity => {
  const items = signal(page.items);
  const filters = signal(noActivityFilters);
  const setCount = computed(() => {
    const { doneBy, doneTo, type, group, dates } = filters.value;
    return [doneBy, doneTo, type, group, dates === "all" ? null : dates].filter(Boolean).length;
  });
  return {
    items,
    hasMore: signal(page.hasMore),
    filters,
    choices,
    isLoading: signal(false),
    setCount,
    ...createSelection(items, page.items[0]?.id ?? null),
  };
};

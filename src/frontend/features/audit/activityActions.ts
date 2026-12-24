// P-21 RF-AU-19: filtering Actividad asks the server again (it may hold years of entries); «Ver más» adds the next
// page of older ones. An answer that comes after a newer request is dropped.
import { listActivity } from "./api";
import type { ActivityFilters } from "./activityTypes";
import { noActivityFilters, type Activity } from "./createActivity";

export interface ActivityActions {
  filter: (change: Partial<ActivityFilters>) => Promise<void>;
  clearFilters: () => Promise<void>;
  loadMore: () => Promise<void>;
}

export const activityActions = (store: Activity): ActivityActions => {
  let asked = 0;
  const load = async (before?: number): Promise<void> => {
    const ask = ++asked;
    store.isLoading.value = true;
    const page = await listActivity(store.filters.value, before);
    if (ask !== asked) return;
    store.items.value = before === undefined ? page.items : [...store.items.value, ...page.items];
    store.hasMore.value = page.hasMore;
    store.isLoading.value = false;
  };
  const filter = (change: Partial<ActivityFilters>): Promise<void> => {
    store.filters.value = { ...store.filters.value, ...change };
    return load();
  };
  return {
    filter,
    clearFilters: () => filter(noActivityFilters),
    loadMore: () => load(store.items.value.at(-1)?.seq),
  };
};

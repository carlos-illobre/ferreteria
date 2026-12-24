// P-21 RF-AU-19: filtering Actividad asks the server again (it may hold years of entries); «Ver más» adds the next
// page of older ones. An answer that comes after a newer request is dropped; one that does not come (no connection,
// the session ended) leaves what is shown and offers «Reintentar» (RF-GE-01).
// The toasts from their own module: ui-kit/client/ui/index loads every component, which needs a page.
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { listActivity } from "./api";
import type { ActivityFilters } from "@shared/audit/types";
import { noActivityFilters, type Activity } from "./createActivity";

export interface ActivityActions {
  filter: (change: Partial<ActivityFilters>) => Promise<void>;
  clearFilters: () => Promise<void>;
  loadMore: () => Promise<void>;
}

export const activityActions = (store: Activity): ActivityActions => {
  let asked = 0;
  // Resolves whether the page came.
  const ask = async (before?: number): Promise<boolean> => {
    const asking = ++asked;
    store.isLoading.value = true;
    const page = await listActivity(store.filters.value, store.choices.today, before).catch(() => null);
    if (asking !== asked) return true;
    store.isLoading.value = false;
    if (page === null) return false;
    store.items.value = before === undefined ? page.items : [...store.items.value, ...page.items];
    store.hasMore.value = page.hasMore;
    return true;
  };
  const load = async (before?: number): Promise<void> => {
    if (await ask(before)) return;
    showFailure({
      text: "No se pudo cargar la actividad",
      retriedText: "Se cargó la actividad",
      isClosable: true,
      onRetry: () => ask(before),
    });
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

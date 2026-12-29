// P-21 RF-AU-19: filtering Actividad asks the server again (it may hold years of entries); «Ver más» adds the next
// page of older ones. An answer that comes after a newer request is dropped; one that does not come (no connection,
// the session ended) leaves what is shown and offers «Reintentar» (RF-GE-01). S4 UI-10: what is shown always matches
// what the filters say: a filter that fails goes back to the one before, and a new request takes away the notice of
// the one before, so a «Reintentar» never adds a page of other filters.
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

const failed = {
  text: "No se pudo cargar la actividad",
  isLoad: true,
  retriedText: "Se cargó la actividad",
  isClosable: true,
};

export const activityActions = (store: Activity): ActivityActions => {
  let asked = 0;
  let closeFailure = (): void => undefined;
  // Resolves whether the page came (or a newer request took its place).
  const ask = async (filters: ActivityFilters, before?: number): Promise<boolean> => {
    const asking = ++asked;
    store.isLoading.value = true;
    const page = await listActivity(filters, before).catch(() => null);
    if (asking !== asked) return true;
    store.isLoading.value = false;
    if (page === null) return false;
    store.items.value = before === undefined ? page.items : [...store.items.value, ...page.items];
    store.hasMore.value = page.hasMore;
    return true;
  };
  const fail = (retry: () => Promise<boolean>): void => {
    closeFailure = showFailure({ ...failed, onRetry: retry });
  };
  // The filters chosen, shown only once their page came; until then, and if it does not, the ones before.
  const apply = async (wanted: ActivityFilters): Promise<boolean> => {
    const previous = store.filters.value;
    store.filters.value = wanted;
    const isShown = await ask(wanted);
    if (!isShown && store.filters.value === wanted) store.filters.value = previous;
    return isShown;
  };
  const filter = async (change: Partial<ActivityFilters>): Promise<void> => {
    closeFailure();
    const wanted = { ...store.filters.value, ...change };
    if (!(await apply(wanted))) fail(() => apply(wanted));
  };
  const loadMore = async (): Promise<void> => {
    closeFailure();
    const [filters, before] = [store.filters.value, store.items.value.at(-1)?.seq];
    if (!(await ask(filters, before))) fail(() => ask(filters, before));
  };
  return { filter, clearFilters: () => filter(noActivityFilters), loadMore };
};

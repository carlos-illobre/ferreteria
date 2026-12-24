// CU-03, S5 SRV-10: the list as the server pages it: a filter asks again for the first page (an answer that comes after
// a newer request is dropped); «Ver más antiguas» adds the next one, each anomaly once. The menu's badge follows the
// open ones over the whole set.
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { AnomaliesData, Anomaly } from "@shared/anomalies/types";
import { listAnomalies } from "./api";
import { queryOf, type Anomalies } from "./createAnomalies";

// How many are open, over every kind.
export const countOpen = (open: AnomaliesData["open"]): void => {
  openAnomalyCount.value = Object.values(open).reduce((sum, count) => sum + count, 0);
};

const withoutRepeats = (items: Anomaly[], page: Anomaly[]): Anomaly[] => {
  const ids = new Set(items.map(({ id }) => id));
  return [...items, ...page.filter(({ id }) => !ids.has(id))];
};

export const anomaliesPaging = (
  store: Anomalies,
): { reload: () => Promise<void>; loadMore: () => Promise<void> } => {
  let asked = 0;
  const load = async (after?: string): Promise<void> => {
    const ask = ++asked;
    store.isLoading.value = true;
    const page = await listAnomalies(queryOf(store, after));
    if (ask !== asked) return;
    store.items.value = after ? withoutRepeats(store.items.value, page.anomalies) : page.anomalies;
    store.open.value = page.open;
    store.total.value = page.total;
    store.next.value = page.next;
    store.isLoading.value = false;
    countOpen(page.open);
  };
  return { reload: () => load(), loadMore: () => load(store.next.value) };
};

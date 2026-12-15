import { showToast } from "@lib/ui/index";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { Anomaly } from "@shared/anomalies/types";
import type { Anomalies, KindFilter, SinceFilter } from "./createAnomalies";

export interface AnomalyActions {
  pickKind: (kind: KindFilter) => void;
  pickSince: (since: SinceFilter) => void;
  toggleDone: () => void;
  // RF-AN-02: marked reviewed with a comment, by the suggested way or the other; «Deshacer» reopens it.
  resolve: (anomaly: Anomaly, how: string, comment: string) => void;
}

// The menu's badge follows the open ones.
export const countOpen = (items: Anomaly[]): void => {
  openAnomalyCount.value = items.filter((anomaly) => !anomaly.review).length;
};

const setReview = (store: Anomalies, id: string, review: Anomaly["review"]): void => {
  store.items.value = store.items.value.map((anomaly) =>
    anomaly.id === id ? { ...anomaly, review } : anomaly,
  );
  countOpen(store.items.value);
};

export const anomalyActions = (store: Anomalies): AnomalyActions => ({
  pickKind: (kind) => (store.kind.value = kind),
  pickSince: (since) => (store.since.value = since),
  toggleDone: () => (store.isDoneShown.value = !store.isDoneShown.value),
  resolve: (anomaly, how, comment) => {
    setReview(store, anomaly.id, { label: "Revisada recién", comment });
    showToast({
      text: `«${anomaly.title}»: ${how.toLowerCase()}`,
      isOk: true,
      onUndo: () => setReview(store, anomaly.id, null),
    });
  },
});

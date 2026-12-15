import { showToast } from "@lib/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { refilter, type Anomalies, type KindFilter, type SinceFilter } from "./createAnomalies";

export interface AnomalyActions {
  pickKind: (kind: KindFilter) => void;
  pickSince: (since: SinceFilter) => void;
  toggleDone: () => void;
  // RF-AN-02: marked reviewed with a comment, by the suggested way or the other; «Deshacer» reopens it.
  resolve: (anomaly: Anomaly, how: string, comment: string) => void;
}

const setReview = (store: Anomalies, id: string, review: Anomaly["review"]): void =>
  refilter(() => {
    store.items.value = store.items.value.map((anomaly) =>
      anomaly.id === id ? { ...anomaly, review } : anomaly,
    );
  });

export const anomalyActions = (store: Anomalies): AnomalyActions => ({
  pickKind: (kind) => refilter(() => (store.kind.value = kind)),
  pickSince: (since) => refilter(() => (store.since.value = since)),
  toggleDone: () => refilter(() => (store.isDoneShown.value = !store.isDoneShown.value)),
  resolve: (anomaly, how, comment) => {
    setReview(store, anomaly.id, { label: "Revisada recién", comment });
    showToast({
      text: `«${anomaly.title}»: ${how.toLowerCase()}`,
      isOk: true,
      onUndo: () => setReview(store, anomaly.id, null),
    });
  },
});

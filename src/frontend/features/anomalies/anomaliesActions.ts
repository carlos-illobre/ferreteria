import { showToast } from "@lib/ui/index";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { Anomaly } from "@shared/anomalies/types";
import { replaceById } from "@shared/arrays/replaceById";
import { applyFix } from "./api";
import type { Anomalies, AnomalyKindFilter, AnomalySinceFilter } from "./createAnomalies";

export interface AnomaliesActions {
  pickKind: (kind: AnomalyKindFilter) => void;
  pickSince: (since: AnomalySinceFilter) => void;
  toggleDone: () => void;
  // RF-AN-02: marked reviewed with a comment, by the suggested way or the other; «Deshacer» reopens it.
  resolve: (anomaly: Anomaly, how: string, comment: string) => void;
  // The suggested way: the backend applies it first (it takes a moment), then it is resolved.
  fix: (anomaly: Anomaly, comment: string) => Promise<void>;
}

// The menu's badge follows the open ones.
export const countOpen = (items: Anomaly[]): void => {
  openAnomalyCount.value = items.filter((anomaly) => !anomaly.review).length;
};

const setReview = (store: Anomalies, id: string, review: Anomaly["review"]): void => {
  store.items.value = replaceById(store.items.value, id, { review });
  countOpen(store.items.value);
};

// `how`: the way it was resolved, said in the toast.
const resolve = (
  store: Anomalies,
  anomaly: Anomaly,
  { how, comment }: { how: string; comment: string },
): void => {
  setReview(store, anomaly.id, { label: "Revisada recién", comment });
  showToast({
    text: `«${anomaly.title}»: ${how.toLowerCase()}`,
    isOk: true,
    onUndo: () => setReview(store, anomaly.id, null),
  });
};

export const anomaliesActions = (store: Anomalies): AnomaliesActions => ({
  pickKind: (kind) => (store.kind.value = kind),
  pickSince: (since) => (store.since.value = since),
  toggleDone: () => (store.isDoneShown.value = !store.isDoneShown.value),
  resolve: (anomaly, how, comment) => resolve(store, anomaly, { how, comment }),
  fix: async (anomaly, comment) => {
    await applyFix(anomaly);
    resolve(store, anomaly, { how: anomaly.fix, comment });
  },
});

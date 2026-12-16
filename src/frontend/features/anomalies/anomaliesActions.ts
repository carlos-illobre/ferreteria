import { showToast } from "@lib/ui/index";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { Anomaly } from "@shared/anomalies/types";
import { replaceById } from "@shared/arrays/replaceById";
import { dayMonth } from "@shared/dates/dayMonth";
import { isoOf } from "@shared/dates/isoOf";
import { applyFix } from "./api";
import type { Anomalies, AnomalyKindFilter, AnomalySinceFilter } from "./createAnomalies";

export interface AnomaliesActions {
  pickKind: (kind: AnomalyKindFilter) => void;
  pickSince: (since: AnomalySinceFilter) => void;
  toggleDone: () => void;
  // RF-AN-02: resolved in one tap, by the suggested way or the other, marks it reviewed; the comment, if
  // none was written, is the way it was resolved. «Deshacer» reopens it.
  resolve: (anomaly: Anomaly, how: string, comment: string) => void;
  // The suggested way: the backend applies it first (it takes a moment), then it is resolved; asking for
  // a new parser leaves it open until the parser arrives (RF-LP-02, RF-LP-04).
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
  setReview(store, anomaly.id, { label: "Revisada recién", comment: comment || how });
  showToast({
    text: `«${anomaly.title}»: ${how.toLowerCase()}`,
    isOk: true,
    onUndo: () => setReview(store, anomaly.id, null),
  });
};

const todayText = (now = new Date()): string =>
  dayMonth(isoOf(now.getFullYear(), now.getMonth(), now.getDate()));

// RF-LP-02: the parser is asked for; the anomaly stays open with «Parser pedido» and the day.
const askParser = (store: Anomalies, anomaly: Anomaly): void => {
  if (anomaly.detail?.type !== "parser") return;
  const detail = { ...anomaly.detail, request: { on: todayText(), state: "waiting" as const } };
  store.items.value = replaceById(store.items.value, anomaly.id, { detail });
  showToast({ text: "Se pidió el parser nuevo: la planilla se importa sola cuando esté", isOk: true });
};

export const anomaliesActions = (store: Anomalies): AnomaliesActions => ({
  pickKind: (kind) => (store.kind.value = kind),
  pickSince: (since) => (store.since.value = since),
  toggleDone: () => (store.isDoneShown.value = !store.isDoneShown.value),
  resolve: (anomaly, how, comment) => resolve(store, anomaly, { how, comment }),
  fix: async (anomaly, comment) => {
    await applyFix(anomaly);
    if (anomaly.kind === "parser") askParser(store, anomaly);
    else resolve(store, anomaly, { how: anomaly.fix, comment });
  },
});

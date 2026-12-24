// CU-03 RF-AN-02 RF-LP-02: what the user does in Anomalías. A resolution shows at once and is sent once «Deshacer»
// is gone (ADR-0027 §3); asking for a parser goes in parserRequestActions.
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { anomalyCountRound } from "@domain/Anomaly/anomalyCountRound";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import type { Anomaly, ResolveAnomaly } from "@shared/anomalies/types";
import { replaceById } from "@shared/arrays/replaceById";
import { resolveAnomaly } from "./api";
import type { Anomalies, AnomalyKindFilter, AnomalySinceFilter } from "./createAnomalies";
import { askOrRetry, downloadSample, isAskingParser } from "./parserRequestActions";

type Way = ResolveAnomaly["way"];

export interface AnomaliesActions {
  pickKind: (kind: AnomalyKindFilter) => void;
  pickSince: (since: AnomalySinceFilter) => void;
  toggleDone: () => void;
  // RF-AN-02: resolved in one tap, by the suggested way («main») or the other, marks it reviewed; the comment, if
  // none was written, is the way it was resolved. «Deshacer» reopens it.
  resolve: (anomaly: Anomaly, way: Way, comment: string) => void;
  // RF-AN-02, RF-CO-08: «Elegir otro»: the provisional product joins the one picked in the product finder.
  link: (anomaly: Anomaly, product: { id: string; name: string }, comment: string) => void;
  // The suggested way; asking for a new parser leaves it open until the parser arrives (RF-LP-02, RF-LP-04).
  fix: (anomaly: Anomaly, comment: string) => Promise<void>;
  // RF-LP-02, RNF-31: «Bajar la muestra» when the new parser could not be asked automatically.
  downloadSample: (id: string) => Promise<void>;
}

// The menu's badge follows the open ones.
export const countOpen = (items: Anomaly[]): void => {
  openAnomalyCount.value = items.filter((anomaly) => !anomaly.review).length;
};

// S5 UI-5: the badge only within the round of the menu's numbers it was done in (anomalyCountRound).
const setReviewOf =
  (store: Anomalies, round = anomalyCountRound.value) =>
  (id: string, review: Anomaly["review"]): void => {
    store.items.value = replaceById(store.items.value, id, { review });
    if (round === anomalyCountRound.value) countOpen(store.items.value);
  };

interface Resolution {
  way: Way;
  comment: string;
  // «Elegir otro»: the product picked, and what it did as the comment when none was written.
  picked?: { productId: string; how: string };
}

// What the server gets: without a comment it writes the way chosen, unless a product was picked.
const bodyOf = (anomaly: Anomaly, { way, comment, picked }: Resolution): ResolveAnomaly =>
  picked
    ? { id: anomaly.id, way, comment: comment || picked.how, productId: picked.productId }
    : { id: anomaly.id, way, comment };

const resolve = (store: Anomalies, anomaly: Anomaly, resolution: Resolution): void => {
  const how = resolution.picked?.how ?? (resolution.way === "main" ? anomaly.fix : anomaly.alt);
  const setReview = setReviewOf(store);
  setReview(anomaly.id, { label: "Revisada recién", comment: resolution.comment || how });
  sendWithUndo({
    toast: { text: `«${anomaly.title}»: ${how.charAt(0).toLowerCase()}${how.slice(1)}`, isOk: true },
    send: (key) => resolveAnomaly(bodyOf(anomaly, resolution), key),
    undo: () => setReview(anomaly.id, null),
    failedText: `No se pudo guardar «${anomaly.title}»`,
    savedText: `Se guardó «${anomaly.title}»`,
  });
};

export const anomaliesActions = (store: Anomalies): AnomaliesActions => ({
  pickKind: (kind) => (store.kind.value = kind),
  pickSince: (since) => (store.since.value = since),
  toggleDone: () => (store.isDoneShown.value = !store.isDoneShown.value),
  resolve: (anomaly, way, comment) => resolve(store, anomaly, { way, comment }),
  link: (anomaly, product, comment) =>
    resolve(store, anomaly, {
      way: "other",
      comment,
      picked: { productId: product.id, how: `Vincular con ${product.name}` },
    }),
  fix: async (anomaly, comment) => {
    if (isAskingParser(anomaly)) return askOrRetry(store, anomaly);
    resolve(store, anomaly, { way: "main", comment });
  },
  downloadSample,
});

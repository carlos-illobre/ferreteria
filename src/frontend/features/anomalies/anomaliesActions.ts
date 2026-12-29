// CU-03 RF-AN-02 RF-LP-02: what the user does in Anomalías. A resolution shows at once and is sent once «Deshacer»
// is gone (ADR-0027 §3); asking for a parser goes in parserRequestActions.
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { anomalyCountRound } from "@domain/Anomaly/anomalyCountRound";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import type { Anomaly, ResolveAnomaly } from "@shared/anomalies/types";
import { replaceById } from "@shared/arrays/replaceById";
import { resolveAnomaly } from "./api";
import { changedMeanwhile } from "./changedMeanwhile";
import { anomaliesPaging, countOpen } from "./anomaliesPaging";
import type { Anomalies, AnomalyKindFilter, AnomalySinceFilter } from "./createAnomalies";
import { askOrRetry, downloadSample, isAskingParser } from "./parserRequestActions";

type Way = ResolveAnomaly["way"];

type Store = Anomalies & { reload: () => Promise<void> };

export interface AnomaliesActions {
  // S5 SRV-10: each filter asks the server again; «Ver más antiguas» brings the next page.
  pickKind: (kind: AnomalyKindFilter) => Promise<void>;
  pickSince: (since: AnomalySinceFilter) => Promise<void>;
  toggleDone: () => Promise<void>;
  loadMore: () => Promise<void>;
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

// Marked reviewed here (or reopened by «Deshacer»): its kind's chip counts one less (or more), and the menu's badge
// follows, only within the round of the menu's numbers it was done in (S5 UI-5, anomalyCountRound).
const setReviewOf =
  (store: Anomalies, round = anomalyCountRound.value) =>
  (anomaly: Anomaly, review: Anomaly["review"]): void => {
    store.items.value = replaceById(store.items.value, anomaly.id, { review });
    const { kind } = anomaly;
    // Never below zero: someone else may have reviewed it already, and the counts came after.
    const count = Math.max(0, (store.open.value[kind] ?? 0) + (review ? -1 : 1));
    store.open.value = { ...store.open.value, [kind]: count };
    if (round === anomalyCountRound.value) countOpen(store.open.value);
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
    : { id: anomaly.id, way, comment, ...(anomaly.seen ? { seen: anomaly.seen } : {}) };

const resolve = (store: Store, anomaly: Anomaly, resolution: Resolution): void => {
  const how = resolution.picked?.how ?? (resolution.way === "main" ? anomaly.fix : anomaly.alt);
  const setReview = setReviewOf(store);
  const failedText = `No se pudo guardar «${anomaly.title}»`;
  setReview(anomaly, { label: "Revisada recién", comment: resolution.comment || how });
  sendWithUndo({
    toast: { text: `«${anomaly.title}»: ${how.charAt(0).toLowerCase()}${how.slice(1)}`, isOk: true },
    send: (key) =>
      resolveAnomaly(bodyOf(anomaly, resolution), key).catch(changedMeanwhile(store, failedText)),
    undo: () => setReview(anomaly, null),
    failedText,
    savedText: `Se guardó «${anomaly.title}»`,
  });
};

const filtering = (
  store: Anomalies,
  { reload, loadMore }: ReturnType<typeof anomaliesPaging>,
): Pick<AnomaliesActions, "pickKind" | "pickSince" | "toggleDone" | "loadMore"> => {
  return {
    pickKind: (kind) => ((store.kind.value = kind), reload()),
    pickSince: (since) => ((store.since.value = since), reload()),
    toggleDone: () => ((store.isDoneShown.value = !store.isDoneShown.value), reload()),
    loadMore,
  };
};

export const anomaliesActions = (anomalies: Anomalies): AnomaliesActions => {
  const paging = anomaliesPaging(anomalies);
  const store = { ...anomalies, reload: paging.reload };
  return {
    ...filtering(anomalies, paging),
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
  };
};

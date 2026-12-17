// CU-03 RF-AN-02 RF-LP-02: what the user does in Anomalías. A resolution shows at once and is sent once «Deshacer»
// is gone (ADR-0027 §3); asking for a parser waits for the server and, if it could not, says so with «Reintentar».
// The toasts from their own modules: lib/ui/index loads every component, which needs a page (the tests run in Node).
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { sendWithUndo } from "@lib/ui/Toast/sendWithUndo";
import { showFailure } from "@lib/ui/Toast/showFailure";
import { showToast } from "@lib/ui/Toast/showToast";
import type { Anomaly, ResolveAnomaly } from "@shared/anomalies/types";
import { replaceById } from "@shared/arrays/replaceById";
import { askParser, resolveAnomaly } from "./api";
import type { Anomalies, AnomalyKindFilter, AnomalySinceFilter } from "./createAnomalies";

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
}

// The menu's badge follows the open ones.
export const countOpen = (items: Anomaly[]): void => {
  openAnomalyCount.value = items.filter((anomaly) => !anomaly.review).length;
};

const setReview = (store: Anomalies, id: string, review: Anomaly["review"]): void => {
  store.items.value = replaceById(store.items.value, id, { review });
  countOpen(store.items.value);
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
  setReview(store, anomaly.id, { label: "Revisada recién", comment: resolution.comment || how });
  sendWithUndo({
    toast: { text: `«${anomaly.title}»: ${how.charAt(0).toLowerCase()}${how.slice(1)}`, isOk: true },
    send: (key) => resolveAnomaly(bodyOf(anomaly, resolution), key),
    undo: () => setReview(store, anomaly.id, null),
    failedText: `No se pudo guardar «${anomaly.title}»`,
    savedText: `Se guardó «${anomaly.title}»`,
  });
};

type ParserAnomaly = Anomaly & { detail: Extract<Anomaly["detail"], { type: "parser" }> };

// RF-LP-02: a sheet no parser reads is resolved by asking for one; one two parsers read is only marked reviewed.
const isAskingParser = (anomaly: Anomaly): anomaly is ParserAnomaly =>
  anomaly.detail?.type === "parser" && anomaly.fix !== "Marcar revisada";

// RF-LP-02: true once asked; the anomaly stays open with «Lector pedido» and the day.
const ask = async (store: Anomalies, anomaly: ParserAnomaly): Promise<boolean> => {
  const request = await askParser(anomaly.id).catch(() => null);
  if (!request) return false;
  store.items.value = replaceById(store.items.value, anomaly.id, { detail: { ...anomaly.detail, request } });
  showToast({ text: "Se pidió el lector nuevo: la planilla se importa sola cuando esté", isOk: true });
  return true;
};

// RF-GE-02: nothing on screen is lost (it stays as it was), so the notice can be closed.
const askOrRetry = async (store: Anomalies, anomaly: ParserAnomaly): Promise<void> => {
  if (await ask(store, anomaly)) return;
  showFailure({
    text: "No se pudo pedir el lector nuevo",
    retriedText: "Se pidió el lector nuevo",
    isClosable: true,
    onRetry: () => ask(store, anomaly),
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
});

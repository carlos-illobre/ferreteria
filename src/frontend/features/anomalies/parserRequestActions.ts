// CU-03 RF-AN-02 RF-LP-02 RNF-31: asking for a new parser from Anomalías waits for the server. Failing for lack of
// connection, it says so with «Reintentar»; when the server could not open the request (no token, GitHub not
// answering), the anomaly says so and offers «Bajar la muestra», and nothing is saved.
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { HttpError } from "@lib/http/HttpError";
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { Anomaly } from "@shared/anomalies/types";
import { replaceById } from "@shared/arrays/replaceById";
import type { ParserRequest } from "@shared/lists/types";
import { askParser, getParserSample } from "./api";
import type { Anomalies, NoAutoRequest } from "./createAnomalies";

export type ParserAnomaly = Anomaly & { detail: Extract<Anomaly["detail"], { type: "parser" }> };

// RF-LP-02: a sheet no parser reads is resolved by asking for one; one two parsers read is only marked reviewed.
export const isAskingParser = (anomaly: Anomaly): anomaly is ParserAnomaly =>
  anomaly.detail?.type === "parser" && anomaly.fix !== "Marcar revisada";

// The server's answers when the request could not be opened (ADR-0025 §4).
const noAutoRequests: Record<string, NoAutoRequest> = {
  parser_request_not_configured: "notConfigured",
  parser_request_failed: "failed",
};

const noAutoRequestOf = (error: unknown): NoAutoRequest | null =>
  (error instanceof HttpError && error.code && noAutoRequests[error.code]) || null;

const setNoAutoRequest = (store: Anomalies, id: string, why: NoAutoRequest | null): void => {
  const others = Object.fromEntries(Object.entries(store.noAutoRequest.value).filter(([key]) => key !== id));
  store.noAutoRequest.value = why ? { ...others, [id]: why } : others;
};

// RF-LP-02: true once asked; the anomaly stays open with «Lector pedido» and the day. Without the automatic request,
// the anomaly says why.
const ask = async (
  store: Anomalies,
  anomaly: ParserAnomaly,
  send: () => Promise<ParserRequest>,
): Promise<boolean> => {
  const request = await send().catch((error: unknown) => {
    setNoAutoRequest(store, anomaly.id, noAutoRequestOf(error));
    return null;
  });
  if (!request) return false;
  setNoAutoRequest(store, anomaly.id, null);
  store.items.value = replaceById(store.items.value, anomaly.id, { detail: { ...anomaly.detail, request } });
  showToast({ text: "Se pidió el lector nuevo: la planilla se importa sola cuando esté", isOk: true });
  return true;
};

const tryDownload = (id: string): Promise<boolean> =>
  getParserSample(id).then(
    () => true,
    () => false,
  );

// RNF-31: the same text the request would carry, as a file; failing, it says so with «Reintentar».
export const downloadSample = async (id: string): Promise<void> => {
  if (await tryDownload(id)) return;
  showFailure({
    text: "No se pudo bajar la muestra",
    retriedText: "Se bajó la muestra",
    isClosable: true,
    onRetry: () => tryDownload(id),
  });
};

// RF-GE-02: nothing on screen is lost (it stays as it was), so the notice can be closed. Without the automatic
// request, retrying would not help: the notice offers the sample instead (the phone's page is already closed).
export const askOrRetry = async (store: Anomalies, anomaly: ParserAnomaly): Promise<void> => {
  const send = sameKey((key) => askParser(anomaly.id, key));
  if (await ask(store, anomaly, send)) return;
  if (store.noAutoRequest.value[anomaly.id]) {
    showToast({
      text: "No se pudo pedir el lector nuevo",
      action: { label: "Bajar la muestra", icon: "download", onClick: () => void downloadSample(anomaly.id) },
    });
    return;
  }
  showFailure({
    text: "No se pudo pedir el lector nuevo",
    retriedText: "Se pidió el lector nuevo",
    isClosable: true,
    onRetry: () => ask(store, anomaly, send),
  });
};

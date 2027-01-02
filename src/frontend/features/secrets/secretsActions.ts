// P-23 RF-CF-16 RF-US-29 ADR-0049 §3: what the secrets screen does. The load window opens once the person confirmed who
// acts, so the key is typed once and never kept on the device. It is tested by the server first: refused, the window
// stays and says why; kept, it closes and the screen is the server's answer. If the confirmation ran out while typing,
// the person confirms again and the window stays with the key, to send it once more. Not confirmed, nothing changes.
// S3 PAN-1 PAN-2: a key is never sent again from a notice: if it could not be sent, the window says so and keeps it,
// «Probar y guardar» tries again, and closing the window drops it.
// The GitHub project of the requests (S3 SRV-2) is no secret: it is sent as any action, and tested the same way; and so is the AI model (ADR-0034 §1).
import { HttpError } from "@lib/http/HttpError";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SaveAiModel, SaveRecipeModel, SaveSecretAnswer, SecretsData } from "@shared/secrets/types";
import {
  deleteSecret,
  getOpenAnomalyCount,
  getSecrets,
  saveAiModel,
  saveIssuesRepo,
  saveRecipeModel,
  saveSecret,
  saveSecretReady,
} from "./api";
import type { SecretAsking, Secrets } from "./createSecrets";
import { secretLooks } from "./secretLooks";

export interface SecretsActions {
  ask: (asking: SecretAsking) => Promise<void>;
  close: () => void;
  save: (value: string) => Promise<void>;
  remove: () => Promise<void>;
  // S3 SRV-2: the GitHub project of the requests, tested with the key in use.
  saveRepo: (repo: string) => Promise<void>;
  // ADR-0034 §1: the model that reads the photos.
  saveModel: (sent: SaveAiModel) => Promise<void>;
  // ADR-0067 §9: the one that writes the recipes of the suppliers' lists.
  saveRecipeModel: (sent: SaveRecipeModel) => Promise<void>;
  // CU-28: the notices as they are now; without an answer the screen keeps what it had.
  refresh: () => Promise<void>;
}

const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

const isConfirmNeeded = (error: unknown): boolean =>
  error instanceof HttpError && error.code === "confirm_needed";

const closeOf = (store: Secrets) => (): void => {
  store.asking.value = null;
  store.refusal.value = null;
  store.isConfirmedAgain.value = false;
  store.hasFailed.value = false;
};

// The window's action, once: busy until the server answers, saved or not.
const busy = async (store: Secrets, act: () => Promise<void>): Promise<void> => {
  store.isBusy.value = true;
  await act();
  store.isBusy.value = false;
};

// RF-CF-27: the anomaly of a key about to expire closes with it; not answered, the menu keeps the number it had.
const recount = (): Promise<void> =>
  getOpenAnomalyCount().then(
    (open) => void (openAnomalyCount.value = open),
    () => undefined,
  );

// RF-CF-29: the endings of the keys come only with the screen, never in an action's answer (ADR-0049 §3.1). Without an answer, or
// once something else changed, what is on screen stays.
const reread = (store: Secrets): Promise<void> => {
  const shown = store.data.value;
  return getSecrets().then(
    (data) => void (store.data.value === shown && (store.data.value = data)),
    () => undefined,
  );
};

const doneOf =
  (store: Secrets) =>
  (data: SecretsData, said: string): void => {
    store.data.value = data;
    closeOf(store)();
    void recount();
    void reread(store);
    showToast({ text: said, icon: "circle-check" });
  };

const askOf =
  (store: Secrets) =>
  async (asking: SecretAsking): Promise<void> => {
    const open = async (): Promise<void> => {
      if (asking.kind === "load") await saveSecretReady();
      closeOf(store)();
      store.asking.value = asking;
    };
    await saveOrRetry(open, {
      text: "No se pudo abrir la carga de la clave",
      retriedText: "Ya podés cargar la clave.",
    });
  };

// RF-US-29: the confirmation ran out while typing: once confirmed again, the window waits for the key once more.
const againOf =
  (store: Secrets) =>
  async (error: unknown): Promise<null> => {
    if (!isConfirmNeeded(error)) throw error;
    await saveSecretReady();
    store.isConfirmedAgain.value = true;
    return null;
  };

const answeredOf =
  (store: Secrets, id: SecretId) =>
  (answer: SaveSecretAnswer | null): void => {
    if (answer?.isSaved) doneOf(store)(answer.data, `${capital(secretLooks[id].what)} cargada.`);
    else if (answer) store.refusal.value = answer.refusal;
  };

// The key its window is about, if one is open.
const idAsked = ({ asking: { value } }: Secrets): SecretId | undefined =>
  value && "id" in value ? value.id : undefined;

const saveOf =
  (store: Secrets) =>
  async (value: string): Promise<void> => {
    const id = idAsked(store);
    if (!id) return;
    const send = async (): Promise<void> => {
      store.isConfirmedAgain.value = false;
      store.hasFailed.value = false;
      try {
        answeredOf(store, id)(await saveSecret({ secret: id, value }).catch(againOf(store)));
      } catch (error) {
        // Not confirmed: nothing failed, the window stays as it was.
        if (isCancelledRequest(error)) return;
        store.refusal.value = null;
        store.hasFailed.value = true;
      }
    };
    await busy(store, send);
  };

const removeOf = (store: Secrets) => async (): Promise<void> => {
  const id = idAsked(store);
  if (!id) return;
  const said = `${capital(secretLooks[id].what)} borrada.`;
  const send = async (key: string): Promise<void> =>
    doneOf(store)(await deleteSecret({ secret: id }, key), said);
  await busy(store, () => saveOrRetry(send, { text: "No se pudo borrar la clave", retriedText: said }));
};

// What the key works with, which is no secret: tested by the server with the key in use before it is kept.
const saveBeside = async (
  store: Secrets,
  save: (key: string) => Promise<SaveSecretAnswer>,
  { said, failed }: { said: string; failed: string },
): Promise<void> => {
  const send = async (key: string): Promise<void> => {
    const answer = await save(key);
    if (answer.isSaved) doneOf(store)(answer.data, said);
    else store.refusal.value = answer.refusal;
  };
  await busy(store, () => saveOrRetry(send, { text: failed, retriedText: said }));
};

export const secretsActions = (store: Secrets): SecretsActions => ({
  ask: askOf(store),
  close: closeOf(store),
  save: saveOf(store),
  remove: removeOf(store),
  saveRepo: (repo) =>
    saveBeside(store, (key) => saveIssuesRepo({ repo }, key), {
      said: "Proyecto de GitHub guardado.",
      failed: "No se pudo guardar el proyecto",
    }),
  saveModel: (sent) =>
    saveBeside(store, (key) => saveAiModel(sent, key), {
      said: "Modelo guardado.",
      failed: "No se pudo guardar el modelo",
    }),
  saveRecipeModel: (sent) =>
    saveBeside(store, (key) => saveRecipeModel(sent, key), {
      said: "Modelo guardado.",
      failed: "No se pudo guardar el modelo",
    }),
  refresh: () => reread(store),
});

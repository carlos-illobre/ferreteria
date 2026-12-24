// P-23 RF-CF-16 RF-US-29 ADR-0049 §3: what the secrets screen does. The load window opens once the person confirmed who
// acts, so the key is typed once and never kept on the device. It is tested by the server first: refused, the window
// stays and says why; kept, it closes and the screen is the server's answer. If the confirmation ran out while typing,
// the person confirms again and the window stays with the key, to send it once more. Not confirmed, nothing changes.
// S3 PAN-1 PAN-2: a key is never sent again from a notice: if it could not be sent, the window says so and keeps it,
// «Probar y guardar» tries again, and closing the window drops it.
// The GitHub project of the requests (S3 SRV-2) is no secret: it is sent as any action, and tested the same way.
import { HttpError } from "@lib/http/HttpError";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SaveSecretAnswer, SecretsData } from "@shared/secrets/types";
import { deleteSecret, saveIssuesRepo, saveSecret } from "./api";
import type { SecretAsking, Secrets } from "./createSecrets";
import { secretLooks } from "./secretLooks";
import { secretsReady, takeSecretLoading } from "./secretsReady";

export interface SecretsActions {
  ask: (asking: SecretAsking) => Promise<void>;
  // Back from confirming away from the page: the load window that waited opens.
  resume: () => Promise<void>;
  close: () => void;
  save: (value: string) => Promise<void>;
  remove: () => Promise<void>;
  // S3 SRV-2: the GitHub project of the requests, tested with the key in use.
  saveRepo: (repo: string) => Promise<void>;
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

const doneOf =
  (store: Secrets) =>
  (data: SecretsData, said: string): void => {
    store.data.value = data;
    closeOf(store)();
    showToast({ text: said, icon: "circle-check" });
  };

const askOf =
  (store: Secrets) =>
  async (asking: SecretAsking): Promise<void> => {
    const open = async (): Promise<void> => {
      if (asking.kind === "load") await secretsReady(asking.id);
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
  (store: Secrets, id: SecretId) =>
  async (error: unknown): Promise<null> => {
    if (!isConfirmNeeded(error)) throw error;
    await secretsReady(id);
    store.isConfirmedAgain.value = true;
    return null;
  };

const answeredOf =
  (store: Secrets, id: SecretId) =>
  (answer: SaveSecretAnswer | null): void => {
    if (answer?.isSaved) doneOf(store)(answer.data, `${capital(secretLooks[id].what)} cargada.`);
    else if (answer) store.refusal.value = answer.refusal;
  };

const saveOf =
  (store: Secrets) =>
  async (value: string): Promise<void> => {
    const id = store.asking.value?.id;
    if (!id) return;
    const send = async (): Promise<void> => {
      store.isConfirmedAgain.value = false;
      store.hasFailed.value = false;
      try {
        answeredOf(store, id)(await saveSecret({ secret: id, value }).catch(againOf(store, id)));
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
  const id = store.asking.value?.id;
  if (!id) return;
  const said = `${capital(secretLooks[id].what)} borrada.`;
  const send = async (): Promise<void> => doneOf(store)(await deleteSecret({ secret: id }), said);
  await busy(store, () => saveOrRetry(send, { text: "No se pudo borrar la clave", retriedText: said }));
};

const saveRepoOf =
  (store: Secrets) =>
  async (repo: string): Promise<void> => {
    const said = "Proyecto de GitHub guardado.";
    const send = async (): Promise<void> => {
      const answer = await saveIssuesRepo({ repo });
      if (answer.isSaved) doneOf(store)(answer.data, said);
      else store.refusal.value = answer.refusal;
    };
    await busy(store, () => saveOrRetry(send, { text: "No se pudo guardar el proyecto", retriedText: said }));
  };

export const secretsActions = (store: Secrets): SecretsActions => {
  const ask = askOf(store);
  return {
    ask,
    resume: async () => {
      const id = takeSecretLoading();
      if (id) await ask({ kind: "load", id });
    },
    close: closeOf(store),
    save: saveOf(store),
    remove: removeOf(store),
    saveRepo: saveRepoOf(store),
  };
};

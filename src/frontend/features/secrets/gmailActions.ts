// CU-28 RF-CR-04 RF-CR-08 RF-CR-09 RF-US-29: what the business Gmail's row does. The keys of its Google project are typed once the person confirmed who acts and never kept on the device, as any
// other key (ADR-0049 §3.1); «Conectar» leaves for Google; «Probar» sends one mail to the same mailbox, and nothing sends another by itself. onChanged brings the notices of the screen up to date.
import { HttpError } from "@lib/http/HttpError";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { SaveMailClient } from "@shared/mail/types";
import { deleteMailbox, getMail, getMailConnect, saveMailClient, saveMailTest, saveSecretReady } from "./api";
import type { Gmail } from "./createGmail";

export interface GmailActions {
  askClient: () => Promise<void>;
  close: () => void;
  saveClient: (keys: SaveMailClient) => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  test: () => Promise<void>;
}

const busy = async (store: Gmail, act: () => Promise<void>): Promise<void> => {
  store.isBusy.value = true;
  await act();
  store.isBusy.value = false;
};

const closeOf = (store: Gmail) => (): void => {
  store.open.value = null;
  store.refusal.value = null;
  store.hasFailed.value = false;
  store.isConfirmedAgain.value = false;
};

const codeOf = (error: unknown): string | null => (error instanceof HttpError ? error.code : null);

const askClientOf = (store: Gmail) => (): Promise<void> => {
  const open = async (): Promise<void> => {
    await saveSecretReady();
    closeOf(store)();
    store.open.value = "client";
  };
  return saveOrRetry(open, {
    text: "No se pudo abrir la carga de las claves",
    retriedText: "Ya podés cargar las claves.",
  });
};

// What keeping the keys ended in: kept, refused by Google, or to be sent once more after confirming again.
const saveClientOf =
  (store: Gmail, onChanged: () => void) =>
  async (keys: SaveMailClient): Promise<void> => {
    const send = async (): Promise<void> => {
      const answer = await saveMailClient(keys);
      if (!answer.isSaved) {
        store.refusal.value = answer.refusal;
        return;
      }
      store.data.value = answer.data;
      closeOf(store)();
      showToast({ text: "Claves de Google cargadas.", icon: "circle-check" });
      onChanged();
    };
    const again = async (error: unknown): Promise<void> => {
      if (codeOf(error) !== "confirm_needed") throw error;
      await saveSecretReady();
      store.isConfirmedAgain.value = true;
    };
    await busy(store, async () => {
      store.refusal.value = null;
      store.hasFailed.value = false;
      store.isConfirmedAgain.value = false;
      await send()
        .catch(again)
        .catch((error: unknown) => {
          store.hasFailed.value = !isCancelledRequest(error);
        });
    });
  };

const connectOf = (store: Gmail) => (): Promise<void> =>
  busy(store, () =>
    saveOrRetry(getMailConnect, {
      text: "No se pudo ir a Google para conectar el Gmail",
      retriedText: "Vamos a Google…",
    }),
  );

const disconnectOf = (store: Gmail, onChanged: () => void) => (): Promise<void> => {
  const said = "Gmail del negocio desconectado.";
  const send = async (key: string): Promise<void> => {
    store.data.value = await deleteMailbox(key);
    closeOf(store)();
    showToast({ text: said, icon: "circle-check" });
    onChanged();
  };
  return busy(store, () => saveOrRetry(send, { text: "No se pudo desconectar el Gmail", retriedText: said }));
};

// What the server says before trying to send (RF-CR-11, RF-CR-13).
const refusals: Record<string, string> = {
  mail_day_limit: "Hoy ya no se pueden mandar más correos.",
  mail_not_connected: "El correo no está conectado.",
};

const testOf = (store: Gmail) => (): Promise<void> => {
  const send = async (key: string): Promise<void> => {
    try {
      store.data.value = await saveMailTest(key);
    } catch (error) {
      const refusal = refusals[codeOf(error) ?? ""];
      if (!refusal) throw error;
      showToast({ text: refusal, icon: "circle-alert" });
      store.data.value = await getMail();
    }
  };
  return busy(store, () =>
    saveOrRetry(send, {
      text: "No se pudo pedir el correo de prueba",
      retriedText: "Correo de prueba pedido.",
    }),
  );
};

export const gmailActions = (store: Gmail, onChanged: () => void): GmailActions => ({
  askClient: askClientOf(store),
  close: closeOf(store),
  saveClient: saveClientOf(store, onChanged),
  connect: connectOf(store),
  disconnect: disconnectOf(store, onChanged),
  test: testOf(store),
});

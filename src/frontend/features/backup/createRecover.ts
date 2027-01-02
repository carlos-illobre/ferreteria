// CU-20 RF-CF-33: the store of «Recuperar una copia»: the copies offered once asked, where the recovery is, and the word being written.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { recoverWord } from "@shared/backup/recoverWord";
import type { RecoverCopy, RecoverData } from "@shared/backup/types";
import {
  deleteBefore,
  getRecoverCopies,
  getRecoverState,
  saveRecoverConfirm,
  saveRecoverLeave,
  saveRecoverPrepare,
} from "./api";

export interface Recover {
  // null: not asked yet.
  copies: Signal<RecoverCopy[] | null>;
  state: Signal<RecoverData>;
  word: Signal<string>;
  isBusy: Signal<boolean>;
  hasWord: ReadonlySignal<boolean>;
  // «Borrar» one of the databases of before asks first; null: nothing asked.
  asking: Signal<RecoverCopy | null>;
  // The server's state again: on opening the screen and on each change it tells.
  refresh: () => Promise<void>;
  look: () => Promise<void>;
  prepare: (copy: RecoverCopy) => Promise<void>;
  leave: () => Promise<void>;
  confirm: () => Promise<void>;
  remove: () => Promise<void>;
}

const nothing: RecoverData = { stage: "idle", plan: null, problem: null, befores: [] };

type Base = Pick<Recover, "copies" | "state" | "word" | "isBusy" | "asking">;

const act = async (store: Base, send: (key: string) => Promise<void>, text: string): Promise<void> => {
  store.isBusy.value = true;
  await saveOrRetry(send, { text, retriedText: "Listo." });
  store.isBusy.value = false;
};

// What the server answers is where the recovery is now.
const follow =
  (store: Base, ask: (key: string) => Promise<RecoverData>) =>
  async (key: string): Promise<void> => {
    store.state.value = await ask(key);
  };

const confirmOf = (store: Base) => async (key: string) => {
  const state = await saveRecoverConfirm(String(store.state.value.plan?.id), key);
  // Shown again with what changed: it is written again too.
  store.word.value = "";
  return state;
};

const removeOf = (store: Base) => async (key: string) => {
  const state = await deleteBefore(String(store.asking.value?.id), key);
  store.asking.value = null;
  return state;
};

const actionsOf = (store: Base): Pick<Recover, "look" | "prepare" | "leave" | "confirm" | "remove"> => ({
  look: () =>
    act(
      store,
      async () => void (store.copies.value = await getRecoverCopies()),
      "No se pudieron traer las copias",
    ),
  prepare: ({ id }) =>
    act(
      store,
      follow(store, (key) => saveRecoverPrepare(id, key)),
      "No se pudo preparar la copia",
    ),
  leave: () => {
    store.word.value = "";
    return act(store, follow(store, saveRecoverLeave), "No se pudo dejar");
  },
  confirm: () => act(store, follow(store, confirmOf(store)), "No se pudo recuperar la copia"),
  remove: () => act(store, follow(store, removeOf(store)), "No se pudo borrar"),
});

export const createRecover = (): Recover => {
  const store: Base = {
    copies: signal(null),
    state: signal(nothing),
    word: signal(""),
    isBusy: signal(false),
    asking: signal(null),
  };
  return {
    ...store,
    ...actionsOf(store),
    hasWord: computed(() => store.word.value.trim().toUpperCase() === recoverWord),
    // Without an answer it stays as it was.
    refresh: () =>
      getRecoverState().then(
        (state) => void (store.state.value = state),
        () => undefined,
      ),
  };
};

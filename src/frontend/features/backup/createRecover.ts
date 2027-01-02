// CU-20 RF-CF-33: the store of «Recuperar una copia»: the copies offered once asked, where the recovery is, and the word being written.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { recoverWord } from "@shared/backup/recoverWord";
import type { RecoverCopy, RecoverState } from "@shared/backup/types";
import {
  getRecoverCopies,
  getRecoverState,
  saveRecoverConfirm,
  saveRecoverLeave,
  saveRecoverPrepare,
} from "./api";

export interface Recover {
  // null: not asked yet.
  copies: Signal<RecoverCopy[] | null>;
  state: Signal<RecoverState>;
  word: Signal<string>;
  isBusy: Signal<boolean>;
  hasWord: ReadonlySignal<boolean>;
  // The server's state again: on opening the screen and on each change it tells.
  refresh: () => Promise<void>;
  look: () => Promise<void>;
  prepare: (copy: RecoverCopy) => Promise<void>;
  leave: () => Promise<void>;
  confirm: () => Promise<void>;
}

const nothing: RecoverState = { stage: "idle", plan: null, problem: null };

type Base = Pick<Recover, "copies" | "state" | "word" | "isBusy">;

const actionsOf = (store: Base): Pick<Recover, "look" | "prepare" | "leave" | "confirm"> => {
  const act = async (send: (key: string) => Promise<void>, text: string): Promise<void> => {
    store.isBusy.value = true;
    await saveOrRetry(send, { text, retriedText: "Listo." });
    store.isBusy.value = false;
  };
  const follow = (ask: (key: string) => Promise<RecoverState>) => async (key: string) => {
    store.state.value = await ask(key);
  };
  return {
    look: () =>
      act(
        async () => void (store.copies.value = await getRecoverCopies()),
        "No se pudieron traer las copias",
      ),
    prepare: ({ id }) =>
      act(
        follow((key) => saveRecoverPrepare(id, key)),
        "No se pudo preparar la copia",
      ),
    leave: async () => {
      store.word.value = "";
      await act(follow(saveRecoverLeave), "No se pudo dejar");
    },
    confirm: () =>
      act(
        follow(async (key) => {
          const state = await saveRecoverConfirm(String(store.state.value.plan?.id), key);
          // Shown again with what changed: it is written again too.
          store.word.value = "";
          return state;
        }),
        "No se pudo recuperar la copia",
      ),
  };
};

export const createRecover = (): Recover => {
  const store: Base = {
    copies: signal(null),
    state: signal(nothing),
    word: signal(""),
    isBusy: signal(false),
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

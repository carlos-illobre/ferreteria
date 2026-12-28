// CU-24 RF-TE-26 (P-25): what «Atajos de teclado» does: look for an action, give it a new key and go back to the
// factory's. Whatever else is done, what was waiting for a key stays as it was.
import type { KeyAction } from "@domain/Shortcuts/keyPlace";
import { changeAll, changeOne } from "./changeKeys";
import type { ShortcutsData } from "./createShortcuts";
import { type WaitForKey, waitForKey } from "./waitForKey";

export interface ShortcutsActions extends WaitForKey {
  open: (place: string) => void;
  search: (query: string) => void;
  // Back to the factory's.
  reset: (action: KeyAction) => void;
  resetAll: () => void;
}

export const shortcutsActions = (store: ShortcutsData): ShortcutsActions => {
  const waiting = waitForKey(store);
  const { cancel } = waiting;
  return {
    ...waiting,
    open: (place) => {
      cancel();
      store.openId.value = place;
    },
    search: (query) => {
      cancel();
      store.query.value = query;
    },
    reset: (action) => {
      cancel();
      changeOne(store, action, { keys: store.factory.get(action.id) ?? null });
    },
    resetAll: () => {
      cancel();
      changeAll(store, [], "Todos los atajos volvieron a como vienen");
    },
  };
};

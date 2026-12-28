// CU-24 RF-TE-26 (P-25): an action waits for its new key, until one stays or it is cancelled.
import { captureKey, type CapturedKey } from "@modules/shortcuts/client/captureKey";
import type { KeyAction } from "@domain/Shortcuts/keyPlace";
import { changeOne } from "./changeKeys";
import type { ShortcutsData } from "./createShortcuts";
import { isTaken, type KeyProblem, takenKey } from "./keyProblem";

export interface WaitForKey {
  // The action waits for its new key.
  askKey: (action: KeyAction) => void;
  // It stays as it was.
  cancel: () => void;
  // The key pressed, though other actions have it.
  swap: () => void;
}

// While it offers to change places, the keyboard also reaches its buttons.
const buttonKeys = ["Enter", "Tab", "Shift+Tab", " "];

export const waitForKey = (store: ShortcutsData): WaitForKey => {
  let stop = (): void => undefined;
  const cancel = (): void => {
    stop();
    store.waiting.value = null;
  };
  const wait = (action: KeyAction, problem: KeyProblem | null): void => {
    store.waiting.value = { action, problem };
    stop = captureKey(
      (key) => onKey(action, key),
      (keys) => isTaken(problem) && buttonKeys.includes(keys),
    );
  };
  const onKey = (action: KeyAction, { keys, why }: CapturedKey): void => {
    if (keys === "Escape") return cancel();
    const problem = why ? { keys, why } : takenKey(store, { action: action.id, keys });
    if (problem) return wait(action, problem);
    cancel();
    changeOne(store, action, { keys });
  };
  return {
    askKey: (action) => {
      cancel();
      wait(action, null);
    },
    cancel,
    swap: () => {
      const waiting = store.waiting.value;
      if (!waiting || !isTaken(waiting.problem)) return;
      const { keys, names, isLeftWithout } = waiting.problem;
      cancel();
      const isEven = names.length === 1 && !isLeftWithout;
      changeOne(store, waiting.action, {
        keys,
        text: isEven ? "Las dos teclas cambiaron de lugar" : undefined,
      });
    },
  };
};

// CU-24 RF-TE-26: a change of the person's keys: on screen at once, with «Deshacer», and saved.
import { comboText } from "@modules/shortcuts/shared/comboText";
import { swapKeys } from "@modules/shortcuts/shared/swapKeys";
import type { Choice } from "@modules/shortcuts/shared/types";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { saveWithUndo } from "@modules/ui-kit/client/ui/Toast/saveWithUndo";
import type { KeyAction } from "@domain/Shortcuts/keyPlace";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { keepShortcuts } from "@domain/Shortcuts/myShortcuts";
import { saveShortcuts } from "./api";
import type { ShortcutsData } from "./createShortcuts";

const keep = (store: ShortcutsData, choices: Choice[]): void => {
  keepShortcuts(choices);
  // What is on screen when it goes, also from «Reintentar».
  void saveOrRetry(() => saveShortcuts({ choices: store.choices.value }), {
    text: "No se pudieron guardar tus atajos",
    retriedText: "Se guardaron tus atajos",
  });
};

// Only the last change offers «Deshacer»: it puts back the whole list there was before it.
let hideLast = (): void => undefined;

export const changeAll = (store: ShortcutsData, choices: Choice[], text: string): void => {
  const who = whoIsIn.peek();
  hideLast();
  hideLast = saveWithUndo({
    // RF-US-31: «Deshacer» once the person left writes nothing on the device.
    save: (each: Choice[]) => {
      if (whoIsIn.peek() === who) keep(store, each);
    },
    before: store.choices.value,
    after: choices,
    text,
    isOk: true,
  });
};

const sayKeys = (name: string, keys: string | null): string =>
  keys === null ? `«${name}» quedó sin tecla` : `«${name}» ahora es ${comboText(keys)}`;

// One action's, and whoever had that key takes the one it leaves.
export const changeOne = (
  store: ShortcutsData,
  { id, name }: KeyAction,
  { keys, text }: { keys: string | null; text?: string | undefined },
): void => {
  const choices = swapKeys(store.table, store.choices.value, { action: id, keys });
  changeAll(store, choices, text ?? sayKeys(name, keys));
};

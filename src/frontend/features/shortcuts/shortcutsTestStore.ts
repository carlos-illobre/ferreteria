// Tests only (CU-24): the store of «Atajos de teclado» with the choices given, and what it shows.
import { keyTable } from "@domain/Shortcuts/keyTable";
import type { Choice } from "@modules/shortcuts/shared/types";
import { createShortcuts, type ShownAction } from "./createShortcuts";
import { shortcutsActions } from "./shortcutsActions";
import type { ShortcutsStore } from "./ShortcutsContext";

export const storeWith = (choices: Choice[] = [], table = keyTable): ShortcutsStore => {
  const shortcuts = createShortcuts(table, { choices });
  return { ...shortcuts, ...shortcutsActions(shortcuts) };
};

export const actionOf = (store: ShortcutsStore, id: string): ShownAction =>
  store.listed.value.flatMap(({ actions }) => actions).find((action) => action.id === id) as ShownAction;

export const keysOf = (store: ShortcutsStore, ...ids: string[]): (string | null)[] =>
  ids.map((id) => actionOf(store, id).keys);

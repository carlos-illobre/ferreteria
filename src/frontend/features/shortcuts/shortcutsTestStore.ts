// Tests only (CU-24): the store of «Atajos de teclado» with the choices given, and what it shows.
import { keyTable } from "@domain/Shortcuts/keyTable";
import { keepShortcuts } from "@domain/Shortcuts/myShortcuts";
import type { Choice } from "@modules/shortcuts/shared/types";
import { createShortcuts, type ShownAction } from "./createShortcuts";
import { shortcutsActions } from "./shortcutsActions";
import type { ShortcutsStore } from "./ShortcutsContext";

export const storeWith = (choices: Choice[] = [], table = keyTable): ShortcutsStore => {
  keepShortcuts(choices);
  const shortcuts = createShortcuts(table);
  return { ...shortcuts, ...shortcutsActions(shortcuts) };
};

// Each save takes its turn: what had to go has gone.
export const saved = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

export const actionOf = (store: ShortcutsStore, id: string): ShownAction =>
  store.listed.value.flatMap(({ actions }) => actions).find((action) => action.id === id) as ShownAction;

export const keysOf = (store: ShortcutsStore, ...ids: string[]): (string | null)[] =>
  ids.map((id) => actionOf(store, id).keys);

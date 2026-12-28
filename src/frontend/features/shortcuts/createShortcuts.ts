// CU-24 RF-TE-26 to RF-TE-28 (P-25): the store of «Atajos de teclado»: the person's table, the keys they changed, the
// screen open beside the list and the action waiting for its new key.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { KeyAction, KeyPlace } from "@domain/Shortcuts/keyPlace";
import { type Keymap, resolveKeymap } from "@modules/shortcuts/shared/keymap";
import { keepShortcuts, myShortcuts } from "@domain/Shortcuts/myShortcuts";
import type { Choice } from "@modules/shortcuts/shared/types";
import type { Shortcuts } from "@shared/settings/types";
import { isShortcutFound } from "./isShortcutFound";
import type { KeyProblem } from "./keyProblem";

export interface WaitingKey {
  action: KeyAction;
  problem: KeyProblem | null;
}

export interface ShownAction extends KeyAction {
  // The person changed it.
  isOwn: boolean;
}

export interface ShownPlace {
  id: string;
  name: string;
  actions: ShownAction[];
  // «2 tuyas»: how many the person changed there, found or not.
  ownCount: number;
}

export interface ShortcutsData {
  // Only what the person may do (RF-TE-27).
  table: KeyPlace[];
  // Its keys, by the action's id.
  factory: ReadonlyMap<string, string | null>;
  choices: Signal<Choice[]>;
  query: Signal<string>;
  openId: Signal<string>;
  waiting: Signal<WaitingKey | null>;
  // The screens with something found, each with its actions and their keys now.
  listed: ReadonlySignal<ShownPlace[]>;
  // The one open, or the first found.
  opened: ReadonlySignal<ShownPlace | null>;
}

const shownPlace = (place: KeyPlace, keymap: Keymap, choices: readonly Choice[]): ShownPlace => {
  const actions = place.actions.map((action) => ({
    ...action,
    keys: keymap[action.id] ?? null,
    isOwn: choices.some((choice) => choice.action === action.id),
  }));
  return { ...place, actions, ownCount: actions.filter(({ isOwn }) => isOwn).length };
};

export const createShortcuts = (table: KeyPlace[], { choices: saved }: Shortcuts): ShortcutsData => {
  keepShortcuts(saved);
  const query = signal("");
  // The first screen: the whole app's come before it.
  const openId = signal((table[1] ?? table[0])?.id ?? "");
  const listed = computed(() => {
    const keymap = resolveKeymap(table, myShortcuts.value);
    return table
      .map((place) => shownPlace(place, keymap, myShortcuts.value))
      .map((place) => ({
        ...place,
        actions: place.actions.filter(
          (action) => !query.value.trim() || isShortcutFound(query.value, action),
        ),
      }))
      .filter(({ actions }) => actions.length > 0);
  });
  return {
    table,
    factory: new Map(table.flatMap(({ actions }) => actions.map(({ id, keys }) => [id, keys] as const))),
    choices: myShortcuts,
    query,
    openId,
    waiting: signal(null),
    listed,
    opened: computed(() => listed.value.find(({ id }) => id === openId.value) ?? listed.value[0] ?? null),
  };
};

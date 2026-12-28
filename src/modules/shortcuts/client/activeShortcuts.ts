// RF-TE-23 to RF-TE-28, ADR-0058 §3: the shortcuts that work now, with the person's keys: those of the whole app and of
// the screen that is open or, with a window open, those that have their button in it.
import { resolveKeymap } from "../shared/keymap";
import { appPlace, type ShortcutAction } from "../shared/types";
import { buttonOf, openWindow, useButton } from "./buttons";
import type { ShortcutsSetup } from "./startShortcuts";

export interface ShownKey {
  button: Element;
  // "Alt+P".
  keys: string;
}

export interface ActiveShortcuts {
  // Does what the key is for; whether it did something.
  act: (combo: string) => boolean;
  // The keys that would do something, each with its button.
  shownNow: () => ShownKey[];
}

type ActionWithKeys = ShortcutAction & { keys: string };

// RF-TE-25: in every window, its main button; nobody changes its key.
const windowMain: ActionWithKeys = { id: "window.main", name: "", keys: "Alt+P" };

// What has no button is of the page: it waits while a window is open.
const runOwn = ({ run }: ShortcutAction, top: Element | null): boolean => {
  if (!run || top) return false;
  run();
  return true;
};

export const createActive = (setup: ShortcutsSetup): ActiveShortcuts => {
  const keymap = resolveKeymap(setup.table, setup.choices);
  const withKeys = (action: ShortcutAction): ActionWithKeys[] => {
    const keys = keymap[action.id] ?? null;
    return keys === null ? [] : [{ ...action, keys }];
  };
  const actionsNow = (top: Element | null): ActionWithKeys[] => {
    const own = setup.table
      .filter(({ id }) => id === appPlace || id === setup.place())
      .flatMap(({ actions }) => actions.flatMap(withKeys));
    return top ? [windowMain, ...own.filter(({ keys }) => keys !== windowMain.keys)] : own;
  };
  const buttonNow = ({ id, isOfRow }: ShortcutAction, top: Element | null): HTMLElement | null => {
    const page = top ?? document.body;
    const within = isOfRow ? setup.row() : page;
    return within && page.contains(within) ? buttonOf(id, within) : null;
  };
  return {
    act: (combo) => {
      const top = openWindow();
      const action = actionsNow(top).find(({ keys }) => keys === combo);
      if (!action) return false;
      const button = buttonNow(action, top);
      if (!button) return runOwn(action, top);
      useButton(button, action.isToButton === true);
      return true;
    },
    shownNow: () => {
      const top = openWindow();
      return actionsNow(top).flatMap((action) => {
        const button = buttonNow(action, top);
        return button ? [{ button, keys: action.keys }] : [];
      });
    },
  };
};

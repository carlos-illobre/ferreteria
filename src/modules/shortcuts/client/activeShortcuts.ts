// RF-TE-23 to RF-TE-28, ADR-0058 §3: the shortcuts that work now, with the person's keys: those of the whole app and of
// the screen that is open or, with a window open, those that have their button in it.
import { resolveKeymap } from "../shared/keymap";
import { appPlace, type ShortcutAction } from "../shared/types";
import { buttonOf, isOnlyFocused, openWindow } from "./buttons";
import { keepTyped } from "./keepTyped";
import { createOnePress } from "./onePress";
import type { ShortcutsSetup } from "./startShortcuts";

export interface ShownKey {
  button: Element;
  // "Alt+P".
  keys: string;
}

export interface ActiveShortcuts {
  // Does what the key is for, once if it is pressed twice by mistake; whether the key is used up. at: the event's time.
  act: (combo: string, at: number) => boolean;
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

type ActionsNow = (top: Element | null) => ActionWithKeys[];

const createActionsNow = (setup: ShortcutsSetup): ActionsNow => {
  const keymap = resolveKeymap(setup.table, setup.choices);
  const withKeys = (action: ShortcutAction): ActionWithKeys[] => {
    const keys = keymap[action.id] ?? null;
    return keys === null ? [] : [{ ...action, keys }];
  };
  return (top) => {
    const own = setup.table
      .filter(({ id }) => id === appPlace || id === setup.place())
      .flatMap(({ actions }) => actions.flatMap(withKeys));
    return top ? [windowMain, ...own.filter(({ keys }) => keys !== windowMain.keys)] : own;
  };
};

// signal: when it stops.
export const createActive = (setup: ShortcutsSetup, signal: AbortSignal): ActiveShortcuts => {
  const once = createOnePress(setup, signal);
  const actionsNow = createActionsNow(setup);
  const buttonNow = ({ id, isOfRow }: ShortcutAction, top: Element | null): HTMLElement | null => {
    const page = top ?? document.body;
    const within = isOfRow ? setup.row() : page;
    return within && page.contains(within) ? buttonOf(id, within) : null;
  };
  const clickOnce = (button: HTMLElement, action: ActionWithKeys, at: number): void => {
    const click = { combo: action.keys, at, isInARow: action.isInARow === true };
    if (!action.isHarmless) {
      if (once.isExtra(click)) return;
      once.did(click);
    }
    keepTyped();
    button.click();
  };
  return {
    act: (combo, at) => {
      const top = openWindow();
      const action = actionsNow(top).find(({ keys }) => keys === combo);
      if (!action) return false;
      const button = buttonNow(action, top);
      if (!button) return runOwn(action, top);
      if (isOnlyFocused(button, action.isToButton)) button.focus();
      else clickOnce(button, action, at);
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

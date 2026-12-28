// RF-TE-20 to RF-TE-28 (ADR-0058 §4): what joins the reusable shortcuts with Ferrebress: the keys of what the person may
// do, theirs if they changed them, the screen that is open, the row marked by the arrows, and the menu and «Otras cosas»,
// which have no button.
import { effect } from "@preact/signals";
import { keyTable } from "@domain/Shortcuts/keyTable";
import { myKeyTable } from "@domain/Shortcuts/myKeyTable";
import { myShortcuts } from "@domain/Shortcuts/myShortcuts";
import { moreNow } from "@modules/keyboard-navigation/client/moreOf";
import type { Navigation } from "@modules/keyboard-navigation/client/startNavigation";
import { startShortcuts } from "@modules/shortcuts/client/startShortcuts";
import { resolveKeymap } from "@modules/shortcuts/shared/keymap";
import type { ShortcutPlace } from "@modules/shortcuts/shared/types";
import { canOpenPlace } from "../canOpenPlace";
import { findScreen } from "../findScreen";
import type { ShownLetter } from "./ShortcutLetters";

const tableWith = (runs: Readonly<Record<string, () => void>>): ShortcutPlace[] =>
  myKeyTable(canOpenPlace).map((place) => ({
    ...place,
    actions: place.actions.map((action) => {
      const run = runs[action.id];
      return run ? { ...action, run } : action;
    }),
  }));

// The marked row (neither the menu nor a tab), or the last line added.
const rowOf =
  ({ marked }: Navigation) =>
  (): Element | null => {
    const element = marked();
    return element && !element.closest("[data-letters], [data-tabs]")
      ? element
      : document.querySelector("[data-latest]");
  };

// «Otras cosas» has no button: its letter goes on the row it would open for.
const moreLetter = (): ShownLetter[] => {
  const row = moreNow()?.row;
  const keys = resolveKeymap(keyTable, myShortcuts.peek())["app.more"];
  return row && keys ? [{ button: row, keys, isOfRow: true }] : [];
};

// Returns how to stop.
export const joinShortcuts = (
  navigation: Navigation,
  drawLetters: (letters: ShownLetter[]) => void,
): (() => void) => {
  const runs = { "app.menu": navigation.toMenu, "app.more": navigation.openMore };
  // It starts again when the person changes a key or may do something else.
  return effect(() =>
    startShortcuts({
      isOn: () => true,
      table: tableWith(runs),
      choices: myShortcuts.value,
      place: () => findScreen(location.pathname)?.id ?? "",
      row: rowOf(navigation),
      showKeys: (keys) => drawLetters(keys.length ? [...keys, ...moreLetter()] : []),
    }),
  );
};

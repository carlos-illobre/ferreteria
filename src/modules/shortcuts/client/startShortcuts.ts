// RF-TE-20 to RF-TE-28, ADR-0058 §3: the shortcuts on the page. Alt and a key does what a click on its button does, in
// the screen that is open or in the window on top; while Alt is held, the host is told which letter goes on which
// button. It listens before the page: a key that is a shortcut writes nothing and moves nothing.
import { comboOf } from "../shared/combo";
import type { Choice, ShortcutPlace } from "../shared/types";
import { type ActiveShortcuts, createActive, type ShownKey } from "./activeShortcuts";
import { isCapturing } from "./capturing";

export interface ShortcutsSetup {
  // Read on each key: the shortcuts are only for the computer.
  isOn: () => boolean;
  table: ShortcutPlace[];
  // Only what the person changed; when it changes, stop and start again.
  choices: Choice[];
  // The screen that is open.
  place: () => string;
  // The row the actions of a row are done on.
  row: () => Element | null;
  // Alt is down; []: it is up.
  showKeys: (keys: ShownKey[]) => void;
  // It starts again with Alt still down, as the stop before said: the letters are shown at once.
  isAltHeld?: boolean;
}

// Alt alone. With Ctrl it is AltGr.
const altCombo = "Alt+Alt";
// RF-TE-20: Alt and a number of the number pad writes a character in Windows (Alt + 64 is @).
const isCharacterCode = (combo: string): boolean => /^Alt\+Numpad\d$/.test(combo);

// The physical key that acted, while it is held: it acts once (RF-TE-13), and writes nothing if Alt comes up first. Of the
// page: the shortcuts may start again meanwhile, as when the person's keys arrive.
let used: string | null = null;

const createOnKeyDown = (
  { isOn }: ShortcutsSetup,
  {
    act,
    show,
    isBrowsers,
  }: Pick<ActiveShortcuts, "act"> & {
    show: () => void;
    isBrowsers: (combo: string) => boolean;
  },
): ((event: KeyboardEvent) => void) => {
  const isUsed = (combo: string, { code, repeat, timeStamp }: KeyboardEvent): boolean => {
    if (!repeat) used = act(combo, timeStamp) ? code : null;
    return used === code;
  };
  // The browser would open its menu.
  const isAlt = (combo: string, isRepeat: boolean): boolean => {
    if (combo === altCombo && !isRepeat) show();
    return combo === altCombo;
  };
  const isForOthers = (event: KeyboardEvent): boolean => event.defaultPrevented || isCapturing() || !isOn();
  return (event) => {
    if (isForOthers(event)) return;
    const combo = comboOf(event);
    if (isBrowsers(combo)) return;
    if (isAlt(combo, event.repeat) || isUsed(combo, event)) event.preventDefault();
  };
};

// Returns how to stop, which says whether the letters were shown.
export const startShortcuts = (setup: ShortcutsSetup): (() => boolean) => {
  const listening = new AbortController();
  const { signal } = listening;
  const { act, shownNow } = createActive(setup, signal);
  let isShown = false;
  const show = (): void => {
    isShown = true;
    setup.showKeys(shownNow());
  };
  const hide = (): void => {
    if (isShown) setup.showKeys([]);
    isShown = false;
  };
  // Since a digit of the number pad, Alt is the browser's until it comes up.
  let isWriting = false;
  const isBrowsers = (combo: string): boolean => {
    if (isCharacterCode(combo)) {
      isWriting = true;
      hide();
    }
    return isWriting;
  };
  const altIsUp = (): void => {
    isWriting = false;
    hide();
  };
  // A shortcut may have changed the buttons while Alt is held: when its key comes up, the page is already drawn.
  const onKeyUp = ({ key }: KeyboardEvent): void => {
    if (key === "Alt") altIsUp();
    else if (isShown) show();
  };
  addEventListener("keydown", createOnKeyDown(setup, { act, show, isBrowsers }), { signal, capture: true });
  addEventListener("keyup", onKeyUp, { signal, capture: true });
  addEventListener("blur", altIsUp, { signal });
  if (setup.isAltHeld) show();
  return () => {
    listening.abort();
    const wasShown = isShown;
    hide();
    return wasShown;
  };
};

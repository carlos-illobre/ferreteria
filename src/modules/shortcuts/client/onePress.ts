// RF-TE-13: a shortcut pressed twice by mistake does one thing. Only a click is held back: what moves the cursor, and what
// the table says is harmless, always passes. Every number of the rule is here.
import { openWindow } from "./buttons";
import type { ShortcutsSetup } from "./startShortcuts";

// A screen or a window that just appeared: whatever is pressed was meant for what was there before. Also the same key
// again on the same button.
const newMs = 600;
// The same key on the next row: only a double tap, so one row after another can go.
const doubleTapMs = 250;

export interface Click {
  combo: string;
  // The event's own time.
  at: number;
  isOfRow: boolean;
}

export interface OnePress {
  // Whether it is one too many.
  isExtra: (click: Click) => boolean;
  did: (click: Click) => void;
}

const never = -Infinity;

// The screen that is open, once one of its buttons is on the page (it may take long to arrive), and the window on top.
const watchChanges = (place: () => string, onChange: (isNew: boolean) => void): (() => void) => {
  let last = place();
  let top = openWindow();
  let isShown = true;
  const lookScreen = (): void => {
    if (last !== place()) isShown = false;
    last = place();
    if (isShown || !document.querySelector(`[data-shortcut^="${last}."]`)) return;
    isShown = true;
    onChange(true);
  };
  return () => {
    lookScreen();
    const now = openWindow();
    if (now !== top) onChange(now !== null);
    top = now;
  };
};

export const createOnePress = ({ place }: Pick<ShortcutsSetup, "place">, signal: AbortSignal): OnePress => {
  let last: Click | null = null;
  let changedAt = never;
  let isNew = false;
  const look = watchChanges(place, (isNewOne) => {
    changedAt = performance.now();
    // Opened with the mouse or with Enter, nothing was pressed twice.
    isNew = isNewOne && last !== null;
  });
  const watching = new MutationObserver(look);
  const watched = { childList: true, subtree: true, attributeFilter: ["inert"] };
  watching.observe(document.body, watched);
  signal.addEventListener("abort", () => watching.disconnect());
  // Who writes, clicks or chooses with Enter has seen what there is now.
  const onSeen = (event: Event): void => {
    if (event.type === "keydown" && (event as KeyboardEvent).key !== "Enter") return;
    changedAt = never;
    last = null;
  };
  for (const type of ["input", "mousedown", "keydown"])
    addEventListener(type, onSeen, { signal, capture: true });
  const isAgain = ({ at, isOfRow }: Click, before: Click): boolean => {
    if (isOfRow) return at - before.at < doubleTapMs;
    const isQuick = at - Math.max(before.at, changedAt) < newMs;
    // Pressed again and again, it goes on being the same press.
    before.at = at;
    return isQuick;
  };
  return {
    isExtra: (click) => {
      look();
      const isSame = last?.combo === click.combo && isAgain(click, last);
      return isSame || (isNew && click.at - changedAt < newMs);
    },
    did: (click) => void (last = click),
  };
};

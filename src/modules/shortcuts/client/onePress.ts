// RF-TE-13: a shortcut pressed twice by mistake does one thing. What the first press did may have opened a window,
// changed the screen or taken the row out: a key pressed right after was meant for what was there before.
import type { ShortcutsSetup } from "./startShortcuts";

const quickMs = 600;

export interface Press {
  combo: string;
  // The event's own time.
  at: number;
  place: string;
  top: Element | null;
  row: Element | null;
}

export const pressNow = (
  { place, row }: Pick<ShortcutsSetup, "place" | "row">,
  { combo, at, top }: Pick<Press, "combo" | "at" | "top">,
): Press => ({ combo, at, top, place: place(), row: row() });

const hasMoved = (last: Press, now: Press): boolean =>
  last.place !== now.place || last.top !== now.top || last.row?.isConnected === false;

export interface OnePress {
  // Whether it is one too many.
  isExtra: (now: Press) => boolean;
  // It did something.
  did: (now: Press) => void;
}

export const createOnePress = (): OnePress => {
  let last: Press | null = null;
  return {
    isExtra: (now) => {
      if (!last) return false;
      const isQuick = now.at - last.at < quickMs;
      const isSame = now.combo === last.combo;
      // Pressed again and again, it goes on being the same press.
      if (isSame) last.at = now.at;
      return isQuick && (isSame || hasMoved(last, now));
    },
    did: (now) => void (last = now),
  };
};

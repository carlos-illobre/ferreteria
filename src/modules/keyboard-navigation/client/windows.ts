// RF-TE-10: with the keyboard, the cursor goes into a window when it opens and comes back when it closes. In a menu the
// cursor stays where it was, and what is marked is the option chosen or the first. Opened with the mouse, nothing moves.
import { enterBox } from "./boxes";
import { isUsable, isReachable, layerSelector, openLayer } from "./layers";
import { chosenOf, home, mark, markByItself, marked, marksIn, onMark } from "./marks";
import { startAmong, startIn } from "./start";
import { focusablesIn } from "./tabInside";
import { watchPage } from "./watchPage";

const box = "input, textarea";

const enterMenu = (layer: Element): void => {
  const first = home(marksIn(layer));
  if (first) mark(first);
};

// Its first box; asking something, the button that does not do it ([data-cancel]).
const firstIn = (layer: HTMLElement): HTMLElement | undefined => {
  const all = focusablesIn(layer);
  return all.find((one) => one.matches(box)) ?? all.find((one) => one.matches("[data-cancel]"));
};

const enterCursor = (layer: HTMLElement): void => {
  layer.tabIndex = -1;
  layer.focus();
};

// With neither, a list with one chosen (a calendar) marks it; anything else takes the cursor itself, where Enter does
// nothing.
const enterList = (layer: HTMLElement): void => {
  if (chosenOf(marksIn(layer))) return enterMenu(layer);
  enterCursor(layer);
};

const enterWindow = (layer: HTMLElement): void => {
  const start = startIn(layer);
  if (start) {
    enterCursor(layer);
    return markByItself(start);
  }
  // The page put the cursor in it already; on something that can be marked (a calendar's day), it is.
  const now = document.activeElement as HTMLElement;
  if (layer.contains(now)) return now.matches("[data-mark]") ? mark(now) : undefined;
  const first = firstIn(layer);
  if (first) enterBox(first);
  else enterList(layer);
};

// Where the cursor was, and the mark.
interface Before {
  cursor: Element | null;
  mark: HTMLElement | null;
}
// Tab took it on from the window, to the next box.
const isElsewhere = (cursor: Element | null): boolean =>
  ![cursor, document.body].includes(document.activeElement);
// Both back, also when the page itself brought the cursor, which takes the mark away.
const comeBack = ({ cursor, mark: before }: Before): void => {
  if (isElsewhere(cursor)) return;
  const kept = [marked(), before].find((one) => one && isUsable(one));
  if (cursor instanceof HTMLElement && isReachable(cursor)) cursor.focus();
  if (kept) markByItself(kept);
};

export interface Windows {
  // The last thing done was with a key, or with the mouse.
  setByKey: (isByKey: boolean) => void;
  stop: () => void;
}

// What the page may move before this sees a window open: that is not how it was.
const rememberBefore = (isKnown: () => boolean): { now: () => Before; stop: () => void } => {
  const before: Before = { cursor: document.activeElement, mark: null };
  const follow = (event: FocusEvent): void => {
    if (isKnown()) before.cursor = event.target as Element;
  };
  const stopMarks = onMark((now) => {
    // Out of its box, the cursor is not there any more.
    if (isKnown()) Object.assign(before, { cursor: document.activeElement, mark: now });
  });
  document.addEventListener("focusin", follow);
  return {
    now: () => ({ ...before }),
    stop: () => {
      stopMarks();
      document.removeEventListener("focusin", follow);
    },
  };
};

interface OpenWindow {
  layer: Element;
  before: Before;
}

const isStillOpen = ({ layer }: OpenWindow): boolean => layer.isConnected && isReachable(layer);

const isLayerIn = (node: Node): boolean =>
  node instanceof Element && (node.matches(layerSelector) || node.querySelector(layerSelector) !== null);

const enter = (layer: Element): void =>
  layer.matches('[role="menu"]') ? enterMenu(layer) : enterWindow(layer as HTMLElement);

export const watchWindows = (isOn: () => boolean): Windows => {
  let isByKey = false;
  let open: OpenWindow[] = [];
  const isKnown = (): boolean => openLayer() === (open.at(-1)?.layer ?? null);
  const last = rememberBefore(isKnown);

  // Forgets the windows that closed; how it was before the first of them, or how it is now.
  const forgetClosed = (): Before => {
    const closed = open.find((one) => !isStillOpen(one));
    open = open.filter(isStillOpen);
    return closed ? closed.before : last.now();
  };
  const move = (go: () => void): void => {
    if (isByKey && isOn()) go();
  };
  const look = (): void => {
    if (isKnown()) return;
    const before = forgetClosed();
    const top = openLayer();
    if (!top || isKnown()) return move(() => comeBack(before));
    open.push({ layer: top, before });
    move(() => enter(top));
  };
  // Only a window that comes, or anything that goes while one is open: a long list that changes costs nothing.
  const stopWatching = watchPage((changes) => {
    const start = startAmong(changes);
    if (start) move(() => markByItself(start));
    if (open.length > 0 || changes.some(({ addedNodes }) => [...addedNodes].some(isLayerIn))) look();
  });
  return {
    setByKey: (isKey) => (isByKey = isKey),
    stop: () => {
      stopWatching();
      last.stop();
    },
  };
};

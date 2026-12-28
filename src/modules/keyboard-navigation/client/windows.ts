// RF-TE-10: with the keyboard, the cursor goes into a window when it opens and comes back when it closes. In a menu the
// cursor stays where it was, and what is marked is the option chosen or the first. Opened with the mouse, nothing moves.
import { isReachable, layerSelector, openLayer } from "./layers";
import { mark, marked, marksIn } from "./marks";
import { focusablesIn } from "./tabInside";
import { watchPage } from "./watchPage";

const chosen = '[aria-checked="true"], [aria-selected="true"], [aria-current="true"], [aria-pressed="true"]';
const box = "input, textarea";

const enterMenu = (layer: Element): void => {
  const options = marksIn(layer);
  const first = options.find((one) => one.matches(chosen)) ?? options[0];
  if (first) mark(first);
};

// Its first box; asking something, the button that does not do it ([data-cancel]).
const firstIn = (layer: HTMLElement): HTMLElement | undefined => {
  const all = focusablesIn(layer);
  return all.find((one) => one.matches(box)) ?? all.find((one) => one.matches("[data-cancel]"));
};

// With neither, a list with one chosen (a calendar) marks it; anything else takes the cursor itself, where Enter does
// nothing.
const enterList = (layer: HTMLElement): void => {
  if (marksIn(layer).some((one) => one.matches(chosen))) return enterMenu(layer);
  layer.tabIndex = -1;
  layer.focus();
};

const enterWindow = (layer: HTMLElement): void => {
  // The page put the cursor in it already; on something that can be marked (a calendar's day), it is.
  const now = document.activeElement as HTMLElement;
  if (layer.contains(now)) return now.matches("[data-mark]") ? mark(now) : undefined;
  const first = firstIn(layer);
  if (first) first.focus();
  else enterList(layer);
};

// The cursor back where it was, without losing what was marked there.
const comeBack = (to: Element | null): void => {
  const kept = marked();
  if (to instanceof HTMLElement && isReachable(to)) to.focus();
  if (kept) mark(kept);
};

export interface Windows {
  // The last thing done was with a key, or with the mouse.
  setByKey: (isByKey: boolean) => void;
  stop: () => void;
}

// A window open and where the cursor was before it.
interface OpenWindow {
  layer: Element;
  from: Element | null;
}

const isStillOpen = ({ layer }: OpenWindow): boolean => layer.isConnected && isReachable(layer);

const enter = (layer: Element): void =>
  layer.matches('[role="menu"]') ? enterMenu(layer) : enterWindow(layer as HTMLElement);

export const watchWindows = (isOn: () => boolean): Windows => {
  let isByKey = false;
  let open: OpenWindow[] = [];
  let lastFocused = document.activeElement;
  const isKnown = (): boolean => openLayer() === (open.at(-1)?.layer ?? null);

  // Forgets the windows that closed; where the cursor was before the first of them, or where it is now.
  const forgetClosed = (): Element | null => {
    const closed = open.find((one) => !isStillOpen(one));
    open = open.filter(isStillOpen);
    return closed ? closed.from : lastFocused;
  };
  const move = (go: () => void): void => {
    if (isByKey && isOn()) go();
  };
  const look = (): void => {
    if (isKnown()) return;
    const from = forgetClosed();
    const top = openLayer();
    if (!top || isKnown()) return move(() => comeBack(from));
    open.push({ layer: top, from });
    move(() => enter(top));
  };
  // The page may put the cursor in a window before this sees it open: that is not where it was.
  const follow = (event: FocusEvent): void => {
    if (isKnown()) lastFocused = event.target as Element;
  };

  // Only a window that comes, or anything that goes while one is open: a long list that changes costs nothing.
  const isLayerIn = (node: Node): boolean =>
    node instanceof Element && (node.matches(layerSelector) || node.querySelector(layerSelector) !== null);
  const stopWatching = watchPage((changes) => {
    if (open.length > 0 || changes.some(({ addedNodes }) => [...addedNodes].some(isLayerIn))) look();
  });
  document.addEventListener("focusin", follow);
  return {
    setByKey: (isKey) => (isByKey = isKey),
    stop: () => {
      stopWatching();
      document.removeEventListener("focusin", follow);
    },
  };
};

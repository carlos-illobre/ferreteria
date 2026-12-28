// ADR-0058 §2: the arrows. They move the mark through the menu, the tabs and the rows while the text cursor stays in its
// box (RF-TE-03); Enter opens what is marked, and nothing else (RF-TE-12); Esc takes the mark away (RF-TE-09). Whatever
// moves the cursor or writes takes it away too, so Enter is never of two things at once (RF-TE-11).
import { isKeyOfField } from "./boxes";
import { mark, marked, openMarked, unmark } from "./marks";
import { type ArrowKey, nextMark } from "./zones";

export interface NavigationSetup {
  // Read on each key: the arrows are only for the computer's view.
  isOn: () => boolean;
}

export interface Navigation {
  stop: () => void;
  marked: () => HTMLElement | null;
}

const isArrow = (key: string): key is ArrowKey => /^Arrow(Up|Down|Left|Right)$/.test(key);
const isPlain = (event: KeyboardEvent): boolean =>
  !(event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.isComposing);

const onArrow = (event: KeyboardEvent, key: ArrowKey): void => {
  if (isKeyOfField(event.target, key)) return;
  const next = nextMark(key);
  // With something marked the arrow is the mark's, also at the edge: the page does not scroll.
  if (next || marked()) event.preventDefault();
  if (next) mark(next);
};

const onEscape = (event: KeyboardEvent): void => {
  if (!marked()) return;
  event.preventDefault();
  unmark();
};

// After the page: a key someone already used is not the navigation's.
const onKey = (event: KeyboardEvent): void => {
  const { key } = event;
  if (event.defaultPrevented || !isPlain(event)) return;
  if (isArrow(key)) onArrow(event, key);
  if (key === "Escape") onEscape(event);
};

// Before the page: the Enter of the mark reaches neither the box nor the button that has the cursor.
const onEnter = (event: KeyboardEvent): void => {
  const element = marked();
  if (event.key !== "Enter" || !isPlain(event) || !element) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  openMarked(element);
};

export const startNavigation = ({ isOn }: NavigationSetup): Navigation => {
  const listening = new AbortController();
  const { signal } = listening;
  const whenOn = (handle: (event: KeyboardEvent) => void) => (event: KeyboardEvent) => {
    if (isOn()) handle(event);
  };
  addEventListener("keydown", whenOn(onEnter), { signal, capture: true });
  addEventListener("keydown", whenOn(onKey), { signal });
  for (const moved of ["mousedown", "input", "focusin"])
    addEventListener(moved, unmark, { signal, capture: true });
  return {
    stop: () => {
      listening.abort();
      unmark();
    },
    marked,
  };
};

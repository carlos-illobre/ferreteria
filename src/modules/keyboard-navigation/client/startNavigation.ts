// ADR-0058 §2: the arrows. They move the mark through the menu, the tabs and the rows while the text cursor stays in its
// box (RF-TE-03); Enter opens what is marked, and nothing else (RF-TE-12); Esc takes the mark away (RF-TE-09). Whatever
// moves the cursor or writes takes it away too, so Enter is never of two things at once (RF-TE-11). A held key, or a barcode reader that types, presses nothing twice
// (RF-TE-13, RF-TE-14), and with a window open Tab stays inside it (RF-TE-08).
import { announceMarks, type Say } from "./announce";
import { enterBox, hasOwnKeys, isKeyOfField, isLineBox } from "./boxes";
import { keepMark } from "./keepMark";
import { drawMarks } from "./markBox";
import { isJustMarked, mark, marked, unmark } from "./marks";
import { choose, createLetters, type Letters, type MenuLetters, watchMenu } from "./menuLetters";
import { type More, moreNow } from "./moreOf";
import { watchMoreRows } from "./moreRows";
import { createOneAction } from "./oneAction";
import { keepTabInside } from "./tabInside";
import { watchWindows, type Windows } from "./windows";
import type { ArrowKey } from "./places";
import { nextMark } from "./zones";

export interface NavigationSetup {
  // Read on each key: the arrows are only for the computer's view.
  isOn: () => boolean;
  // What a screen reader hears of what is marked: «Customers, 5 of 15».
  say: Say;
  // The mark came into the menu with its letters working, or left: the host shows them, and all its sections.
  onMenu: (isIn: boolean) => void;
  // «More» of the marked row: the host draws it as a menu ([role=menu]), each option with data-mark and its data-key,
  // and closes it with Esc or once one is chosen.
  drawMore: (more: More) => void;
}

export interface Navigation {
  toMenu: () => void;
  openMore: () => void;
  stop: () => void;
  marked: () => HTMLElement | null;
}

const isArrow = (key: string): key is ArrowKey => /^Arrow(Up|Down|Left|Right)$/.test(key);
const isPlain = (event: KeyboardEvent): boolean =>
  !(event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.isComposing);

// A box takes the cursor itself, to write in it.
const goTo = (next: HTMLElement): void => {
  if (!next.matches("textarea") && !isLineBox(next)) return mark(next);
  unmark();
  enterBox(next);
};

// With something marked the arrow is the mark's, also at the edge: the page does not scroll.
const move = (event: KeyboardEvent, next: HTMLElement | null, now: HTMLElement | null): void => {
  if (next ?? now) event.preventDefault();
  if (next) goTo(next);
};
const onArrow = (event: KeyboardEvent, key: ArrowKey): void => {
  const now = marked();
  // With something marked they are the mark's, also over a text.
  if (!now && isKeyOfField(event.target, key)) return;
  move(event, nextMark(key, now) ?? null, now);
};

// Out of what has its own keys, once it has no use for Esc.
const leaveOwnKeys = (event: KeyboardEvent): void => {
  if (event.key === "Escape") (document.activeElement as HTMLElement | null)?.blur();
};

const onEscape = (event: KeyboardEvent, menu: MenuLetters): void => {
  if (!marked()) return;
  event.preventDefault();
  if (!menu.leaveMenu()) unmark();
};

const onKey = (event: KeyboardEvent, menu: MenuLetters): void => {
  const { key } = event;
  keepTabInside(event);
  if (!isPlain(event)) return;
  if (isArrow(key)) onArrow(event, key);
  if (key === "Escape") onEscape(event, menu);
};

// After the page: a key someone already used is not the navigation's.
const onLast = (event: KeyboardEvent, menu: MenuLetters): void => {
  if (event.defaultPrevented) return;
  if (hasOwnKeys(event.target)) leaveOwnKeys(event);
  else onKey(event, menu);
};

// Nobody else gets the key.
const take = (event: KeyboardEvent): void => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

const isEnter = (event: KeyboardEvent): boolean => event.key === "Enter" && isPlain(event);

// Before the page: the Enter of the mark reaches neither the box nor the button that has the cursor.
// A reader's opens nothing, also with the cursor in a box.
const onEnter = (event: KeyboardEvent, isGlued: boolean): void => {
  const element = isEnter(event) ? marked() : null;
  if (!element) return;
  take(event);
  if (!(isGlued || isJustMarked())) choose(element);
};

type Handle = (event: KeyboardEvent) => void;

// Before the page: what presses nothing, the letters alone and the Enter of the mark.
const createFirst = (letters: Letters, windows: Windows): { onDown: Handle; onUp: Handle } => {
  const oneAction = createOneAction();
  const onDown = (event: KeyboardEvent): void => {
    windows.setByKey(true);
    if (hasOwnKeys(event.target)) return;
    letters.settle(event);
    const isGlued = oneAction.isGlued(event);
    const isLetter = isPlain(event) && letters.take(event, isGlued);
    if (oneAction.isExtra(event, isGlued) || isLetter) take(event);
    else onEnter(event, isGlued);
  };
  const onUp = (event: KeyboardEvent): void => {
    if (oneAction.isExtraUp(event)) take(event);
  };
  return { onDown, onUp };
};

// RF-TE-11: the mark goes with a click, with what is written and when the cursor moves to something else.
const unmarkOnMoves = (first: AddEventListenerOptions): void => {
  for (const moved of ["mousedown", "input"]) addEventListener(moved, () => unmark(), first);
  addEventListener("focusin", ({ target }) => target !== marked() && unmark(), first);
};

const openMore = (drawMore: NavigationSetup["drawMore"]): void => {
  const more = moreNow();
  if (more) drawMore(more);
};

export const startNavigation = ({ isOn, say, onMenu, drawMore }: NavigationSetup): Navigation => {
  const listening = new AbortController();
  const { signal } = listening;
  const first = { signal, capture: true };
  const whenOn = (handle: (event: KeyboardEvent) => void) => (event: KeyboardEvent) => {
    if (isOn()) handle(event);
  };
  const letters = createLetters();
  const windows = watchWindows(isOn);
  const menu = watchMenu(onMenu);
  const stops = [
    drawMarks(),
    announceMarks(say),
    keepMark(),
    watchMoreRows(isOn),
    windows.stop,
    menu.stop,
    letters.stop,
  ];
  const { onDown, onUp } = createFirst(letters, windows);
  addEventListener("keydown", whenOn(onDown), first);
  addEventListener("keyup", whenOn(onUp), first);
  addEventListener(
    "keydown",
    whenOn((event) => onLast(event, menu)),
    { signal },
  );
  unmarkOnMoves(first);
  addEventListener("mousedown", () => windows.setByKey(false), first);
  return {
    stop: () => {
      listening.abort();
      unmark();
      for (const stop of stops) stop();
    },
    marked,
    toMenu: menu.toMenu,
    openMore: () => openMore(drawMore),
  };
};

// ADR-0058 §2: the arrows. They move the mark through the menu, the tabs, the rows and the boxes, where the text cursor
// goes only with Enter or Tab (RF-TE-03); Enter opens what is marked, and nothing else (RF-TE-12); Esc takes the mark away (RF-TE-09). Whatever
// moves the cursor or writes takes it away too, so Enter is never of two things at once (RF-TE-11). A held key, or a barcode reader that types, presses nothing twice
// (RF-TE-13, RF-TE-14), and with a window open Tab stays inside it (RF-TE-08).
import { announceMarks, type Say } from "./announce";
import { hasOwnKeys, isBox, isKeyOfField } from "./boxes";
import { enterMarked, leaveBox, markNext, writeInSearch } from "./cursor";
import { keepMark } from "./keepMark";
import { createMainBox, type MainBox } from "./mainBox";
import { drawMarks } from "./markBox";
import { isJustMarked, marked, unmark } from "./marks";
import { choose, createLetters, type Letters, type MenuLetters, watchMenu } from "./menuLetters";
import { type More, moreNow } from "./moreOf";
import { watchMoreRows } from "./moreRows";
import { createOneAction } from "./oneAction";
import { createTabBoxes, type TabBoxes } from "./tabBoxes";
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
  // A selector of the main buttons (of a window, of a form): Tab goes to the one there is after the last box.
  mainButton: string;
}

export interface Navigation {
  toMenu: () => void;
  openMore: () => void;
  // A screen opens: the cursor goes to its main box ([data-main-box]).
  toMainBox: () => void;
  stop: () => void;
  marked: () => HTMLElement | null;
}

type Handle = (event: KeyboardEvent) => void;
const isArrow = (key: string): key is ArrowKey => /^Arrow(Up|Down|Left|Right)$/.test(key);
const isPlain = (event: KeyboardEvent): boolean =>
  !(event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.isComposing);

// With something marked the arrow is the mark's, also at the edge: the page does not scroll.
const move = (event: KeyboardEvent, next: HTMLElement | null, now: HTMLElement | null): void => {
  if (next ?? now) event.preventDefault();
  if (next) markNext(next);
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
  if (!isPlain(event)) return;
  if (isArrow(key)) onArrow(event, key);
  if (key === "Escape") onEscape(event, menu);
};

// After the page: a key someone already used is not the navigation's.
const createLast =
  (menu: MenuLetters, tab: TabBoxes): Handle =>
  (event) => {
    if (event.defaultPrevented) return;
    if (hasOwnKeys(event.target)) return leaveOwnKeys(event);
    tab.onTab(event);
    writeInSearch(event);
    onKey(event, menu);
  };

// Nobody else gets the key.
const take = (event: KeyboardEvent): void => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

const isEnter = (event: KeyboardEvent): boolean => event.key === "Enter" && isPlain(event);

// Before the page: the Enter of the mark reaches neither the box nor the button that has the cursor.
// A reader's opens nothing, also with the cursor in a box.
const onEnter = (event: KeyboardEvent, isGlued: boolean, open: (element: HTMLElement) => void): void => {
  const element = isEnter(event) ? marked() : null;
  if (!element) return;
  take(event);
  if (!(isGlued || isJustMarked())) open(element);
};

interface First {
  letters: Letters;
  windows: Windows;
  mainBox: MainBox;
}
// Before the page: what presses nothing, the letters alone and the Enter of the mark.
const createFirst = ({ letters, windows, mainBox }: First): { onDown: Handle; onUp: Handle } => {
  const oneAction = createOneAction();
  const open = (element: HTMLElement): void => {
    if (!enterMarked(element)) choose(element, mainBox.enter);
  };
  const onDown = (event: KeyboardEvent): void => {
    windows.setByKey(true);
    if (hasOwnKeys(event.target)) return;
    letters.settle(event);
    const isGlued = oneAction.isGlued(event);
    const isLetter = isPlain(event) && letters.take(event, isGlued);
    if (oneAction.isExtra(event, isGlued) || isLetter) take(event);
    else onEnter(event, isGlued, open);
  };
  const onUp = (event: KeyboardEvent): void => {
    if (oneAction.isExtraUp(event)) take(event);
  };
  return { onDown, onUp };
};

// RF-TE-11: the mark goes with a click, with what is written and when the cursor moves to something else.
const unmarkOnMoves = (first: AddEventListenerOptions, windows: Windows): void => {
  addEventListener("mousedown", () => windows.setByKey(false), first);
  for (const moved of ["mousedown", "input"]) addEventListener(moved, () => unmark(), first);
  addEventListener("focusin", ({ target }) => (isBox(target) || target !== marked()) && unmark(), first);
};

const openMore = (drawMore: NavigationSetup["drawMore"]): void => {
  const more = moreNow();
  if (more) drawMore(more);
};

export const startNavigation = ({ isOn, ...host }: NavigationSetup): Navigation => {
  const listening = new AbortController();
  const { signal } = listening;
  const first = { signal, capture: true };
  const whenOn = (handle: (event: KeyboardEvent) => void) => (event: KeyboardEvent) => {
    if (isOn()) handle(event);
  };
  const mainBox = createMainBox(isOn);
  const letters = createLetters(mainBox.enter);
  const windows = watchWindows(isOn);
  const menu = watchMenu(host.onMenu);
  const tab = createTabBoxes(host.mainButton);
  const stops = [
    () => listening.abort(),
    () => unmark(),
    drawMarks(),
    announceMarks(host.say),
    keepMark(),
    watchMoreRows(isOn),
    windows.stop,
    menu.stop,
    letters.stop,
    mainBox.stop,
    tab.stop,
  ];
  const before = createFirst({ letters, windows, mainBox });
  addEventListener("keydown", whenOn(before.onDown), first);
  addEventListener("keyup", whenOn(before.onUp), first);
  // Before the document, where a page closes its windows.
  document.documentElement.addEventListener("keydown", whenOn(leaveBox), { signal });
  addEventListener("keydown", whenOn(createLast(menu, tab)), { signal });
  unmarkOnMoves(first, windows);
  return {
    stop: () => stops.forEach((stop) => stop()),
    marked,
    toMenu: menu.toMenu,
    openMore: () => openMore(host.drawMore),
    toMainBox: mainBox.enter,
  };
};

// RF-TE-03: how the cursor goes into a box that is only marked, and out of it.
import { enterBox, hasOwnKeys, isBox, search } from "./boxes";
import { isUsable, layerSelector, openLayer, topLayer } from "./layers";
import { mark, marked, unmark } from "./marks";
import { isCharacter } from "./oneAction";

// The cursor stays in a search box, where what is written goes on searching; out of any other, so nothing is written in
// one box with the mark on another.
const leaveFor = (next: HTMLElement): void => {
  const cursor = document.activeElement as HTMLElement;
  if (cursor !== next && isBox(cursor) && !cursor.matches(search)) cursor.blur();
};
export const markNext = (next: HTMLElement): void => {
  if (isBox(next)) leaveFor(next);
  mark(next);
};

// Enter, on what is marked, or Tab. False: it is no box.
export const enterMarked = (now: HTMLElement): boolean => {
  if (!isBox(now)) return false;
  unmark();
  enterBox(now);
  return true;
};

// Tab, with a box marked, goes into it; when the cursor is there already, on to the next thing, as always.
const enterAhead = (now: HTMLElement | null): boolean =>
  now !== null && now !== document.activeElement && enterMarked(now);
export const isTabIn = (event: KeyboardEvent): boolean => {
  if (event.key !== "Tab" || event.shiftKey || !enterAhead(marked())) return false;
  event.preventDefault();
  return true;
};

// In the window on top, or in the page with none open.
const isInTop = (box: HTMLElement): boolean => openLayer()?.contains(box) ?? true;
// Not while its own list or calendar is open, nor with something else marked: Esc is of that.
const isFree = (box: HTMLElement): boolean =>
  box.getAttribute("aria-expanded") !== "true" && [null, box].includes(marked()) && isInTop(box);

const isEscape = ({ key, defaultPrevented }: KeyboardEvent): boolean => key === "Escape" && !defaultPrevented;
const isWritten = (target: HTMLElement): boolean => isBox(target) && !hasOwnKeys(target);

// Esc takes the cursor out of its box, and the mark stays on it. It comes before closing the window it is in.
export const leaveBox = (event: KeyboardEvent): void => {
  const box = event.target as HTMLElement;
  if (!isEscape(event) || !isWritten(box) || !isFree(box)) return;
  event.preventDefault();
  event.stopPropagation();
  box.blur();
  if (isUsable(box)) mark(box);
};

// In no box nor button: in the page, or in a window that has it itself.
const isLoose = (cursor: Element): boolean => cursor.matches(`body, ${layerSelector}`);
const isWriting = (event: KeyboardEvent): boolean => event.key !== " " && isCharacter(event);

// With something marked and the cursor nowhere, what is written, or what a barcode reader types, goes to the search box:
// it is not lost. With none, nowhere, as without the arrows.
export const writeInSearch = (event: KeyboardEvent): void => {
  if (!isWriting(event) || !marked() || !isLoose(document.activeElement as Element)) return;
  const boxes = [...topLayer().querySelectorAll<HTMLElement>(search)];
  boxes.find(isUsable)?.focus();
};

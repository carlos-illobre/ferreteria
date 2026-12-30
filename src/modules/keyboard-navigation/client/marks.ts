// RF-TE-03, RF-TE-04: the mark, apart from the browser's focus. It is the attribute data-marked, so whoever draws it
// reads it from the page; each change is told with the event «keyboard:mark» on the document. One at a time in each
// window: what was marked behind an open one waits there, and counts again when it closes (RF-TE-10).
import { isUsable, topLayer } from "./layers";

const markedAttribute = "data-marked";

export const isChosen = (element: Element): boolean =>
  element.matches(
    ':is([aria-checked], [aria-selected], [aria-pressed], [aria-current]):not([aria-checked="false"], [aria-selected="false"], [aria-pressed="false"], [aria-current="false"])',
  );
export const chosenOf = <T extends Element>(items: T[]): T | undefined => items.find(isChosen);
// The one that is open or chosen, or the first.
export const home = <T extends Element>(items: T[]): T | undefined => chosenOf(items) ?? items[0];

// Asked of each one, whether it can be used costs: of a long list, only of the ones needed.
export const allMarksIn = (root: Element): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>("[data-mark]"),
];
export const marksIn = (root: Element): HTMLElement[] => allMarksIn(root).filter(isUsable);

// What is marked in the window on top, while it can still be used.
export const marked = (): HTMLElement | null =>
  [...topLayer().querySelectorAll<HTMLElement>(`[${markedAttribute}]`)].find(isUsable) ?? null;

// Also what waits behind a window.
export const allMarked = (): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>(`[${markedAttribute}]`)].filter(isUsable);

const change = (before: HTMLElement | null, next: HTMLElement | null): void => {
  before?.removeAttribute(markedAttribute);
  next?.setAttribute(markedAttribute, "");
  next?.scrollIntoView({ block: "nearest" });
  document.dispatchEvent(new CustomEvent("keyboard:mark", { detail: next }));
};

let ownAt = -Infinity;
// By an arrow, or following what was marked.
export const mark = (element: HTMLElement): void => {
  ownAt = -Infinity;
  change(marked(), element);
};
// RF-TE-13: put there by itself, where something just appeared or closed, it takes no Enter for a moment: that one was
// meant for what was there before.
const newMs = 600;
export const markByItself = (element: HTMLElement): void => {
  mark(element);
  ownAt = performance.now();
};
export const isJustMarked = (): boolean => performance.now() - ownAt < newMs;

// Tells what is marked now each time it changes, so nobody looks for it again. Returns how to stop.
export const onMark = (handle: (now: HTMLElement | null) => void): (() => void) => {
  const tell = (event: Event): void => handle((event as CustomEvent<HTMLElement | null>).detail);
  document.addEventListener("keyboard:mark", tell);
  return () => document.removeEventListener("keyboard:mark", tell);
};

export const unmark = (now = marked()): void => {
  if (now) change(now, null);
};

// RF-TE-06: what a click on the marked thing does; inside it, what says it is the main thing.
export const openMarked = (element: HTMLElement): void => {
  const main = element.querySelector<HTMLElement>("[data-mark-main]") ?? element;
  if (isUsable(main)) main.click();
};

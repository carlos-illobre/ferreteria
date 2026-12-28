// RF-TE-03, RF-TE-04: the mark, apart from the browser's focus. It is the attribute data-marked, so whoever draws it
// reads it from the page; each change is told with the event «keyboard:mark» on the document. One at a time in each
// window: what was marked behind an open one waits there, and counts again when it closes (RF-TE-10).
import { isUsable, topLayer } from "./layers";

const markedAttribute = "data-marked";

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

export const mark = (element: HTMLElement): void => change(marked(), element);

// Tells what is marked now each time it changes, so nobody looks for it again. Returns how to stop.
export const onMark = (handle: (now: HTMLElement | null) => void): (() => void) => {
  const tell = (event: Event): void => handle((event as CustomEvent<HTMLElement | null>).detail);
  document.addEventListener("keyboard:mark", tell);
  return () => document.removeEventListener("keyboard:mark", tell);
};

export const unmark = (): void => {
  const now = marked();
  if (now) change(now, null);
};

// RF-TE-06: what a click on the marked thing does; inside it, what says it is the main thing.
export const openMarked = (element: HTMLElement): void => {
  const main = element.querySelector<HTMLElement>("[data-mark-main]") ?? element;
  if (isUsable(main)) main.click();
};

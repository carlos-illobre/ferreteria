// RF-TE-03, RF-TE-04: the mark, apart from the browser's focus. It is the attribute data-marked, so whoever draws it
// reads it from the page; each change is told with the event «keyboard:mark» on the document. One at a time in each
// window: what was marked behind an open one waits there, and counts again when it closes (RF-TE-10).
import { isUsable, topLayer } from "./layers";

const markedAttribute = "data-marked";

export const marksIn = (root: Element): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>("[data-mark]")].filter(isUsable);

// What is marked in the window on top, while it can still be used.
export const marked = (): HTMLElement | null =>
  [...topLayer().querySelectorAll<HTMLElement>(`[${markedAttribute}]`)].find(isUsable) ?? null;

// Also what waits behind a window.
export const allMarked = (): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>(`[${markedAttribute}]`)].filter(isUsable);

const change = (next: HTMLElement | null): void => {
  marked()?.removeAttribute(markedAttribute);
  next?.setAttribute(markedAttribute, "");
  next?.scrollIntoView({ block: "nearest" });
  document.dispatchEvent(new CustomEvent("keyboard:mark", { detail: next }));
};

export const mark = (element: HTMLElement): void => change(element);

export const unmark = (): void => {
  if (marked()) change(null);
};

// RF-TE-06: what a click on the marked thing does; inside it, what says it is the main thing.
export const openMarked = (element: HTMLElement): void =>
  (element.querySelector<HTMLElement>("[data-mark-main]") ?? element).click();

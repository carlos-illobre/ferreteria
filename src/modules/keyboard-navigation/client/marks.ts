// RF-TE-03, RF-TE-04: the mark, one at a time, apart from the browser's focus. It is the attribute data-marked, so
// whoever draws it reads it from the page; each change is told with the event «keyboard:mark» on the document.
import { isUsable, topLayer } from "./layers";

const markedAttribute = "data-marked";

export const marksIn = (root: Element): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>("[data-mark]")].filter(isUsable);

const markedElement = (): HTMLElement | null => document.querySelector<HTMLElement>(`[${markedAttribute}]`);

// What is marked and can still be used: behind a window open since, it does not count.
export const marked = (): HTMLElement | null => {
  const element = markedElement();
  return element && isUsable(element) && topLayer().contains(element) ? element : null;
};

const change = (next: HTMLElement | null): void => {
  markedElement()?.removeAttribute(markedAttribute);
  next?.setAttribute(markedAttribute, "");
  next?.scrollIntoView({ block: "nearest" });
  document.dispatchEvent(new CustomEvent("keyboard:mark", { detail: next }));
};

export const mark = (element: HTMLElement): void => change(element);

export const unmark = (): void => {
  if (markedElement()) change(null);
};

// RF-TE-06: what a click on the marked thing does; inside it, what says it is the main thing.
export const openMarked = (element: HTMLElement): void =>
  (element.querySelector<HTMLElement>("[data-mark-main]") ?? element).click();

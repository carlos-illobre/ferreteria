// RF-TE-08: Tab is the browser's, but with a window open it goes round inside it instead of reaching what is behind.
import { isReachable, openLayer } from "./layers";

const focusable = "a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]";

export const focusablesIn = (layer: Element): HTMLElement[] =>
  [...layer.querySelectorAll<HTMLElement>(focusable)].filter(
    (element) => isReachable(element) && element.tabIndex >= 0,
  );

// Where Tab goes when the browser would leave the window: its other end, or, with nothing to reach in it, nowhere.
// undefined: the browser knows.
const roundTo = (layer: Element, isBack: boolean): HTMLElement | null | undefined => {
  const inOrder = isBack ? focusablesIn(layer).reverse() : focusablesIn(layer);
  const now = document.activeElement;
  const isStaying = inOrder.slice(0, -1).some((element) => element === now);
  return isStaying ? undefined : (inOrder[0] ?? null);
};

export const keepTabInside = (event: KeyboardEvent): void => {
  const layer = event.key === "Tab" ? openLayer() : null;
  if (!layer) return;
  const next = roundTo(layer, event.shiftKey);
  if (next === undefined) return;
  event.preventDefault();
  next?.focus();
};

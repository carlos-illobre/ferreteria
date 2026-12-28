// RF-TE-04, RF-TE-10: what is on top of the page (a window, a menu, the calendar) and what can be used in it.
const layerSelector = '[role="dialog"], [role="menu"], [aria-modal="true"]';

export const isUsable = (element: Element): boolean =>
  element.checkVisibility() && !element.hasAttribute("disabled") && element.closest("[inert]") === null;

// The newest window open, the last one in the page; none: null.
export const openLayer = (): Element | null =>
  [...document.querySelectorAll(layerSelector)].filter(isUsable).at(-1) ?? null;

// The window an element is in; in none, the page.
export const layerOf = (element: Element): Element => element.closest(layerSelector) ?? document.body;

export const topLayer = (): Element => openLayer() ?? document.body;

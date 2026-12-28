// RF-TE-04, RF-TE-10: what is on top of the page (a window, a menu, the calendar) and what can be used in it.
export const layerSelector = '[role="dialog"], [role="menu"], [aria-modal="true"]';

const isThere = (element: Element): boolean =>
  element.checkVisibility() && element.closest("[inert]") === null;

// The cursor can stand on it.
export const isReachable = (element: Element): boolean =>
  isThere(element) && !element.hasAttribute("disabled");

// And it does something: a button that is saving (aria-busy) is off, though the cursor may be on it.
export const isUsable = (element: Element): boolean =>
  isReachable(element) && element.getAttribute("aria-busy") !== "true";

// The newest window open, the last one in the page; none: null.
export const openLayer = (): Element | null =>
  [...document.querySelectorAll(layerSelector)].filter(isThere).at(-1) ?? null;

// The window an element is in; in none, the page.
export const layerOf = (element: Element): Element => element.closest(layerSelector) ?? document.body;

export const topLayer = (): Element => openLayer() ?? document.body;

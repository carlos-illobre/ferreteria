// RF-TE-23 to RF-TE-25, ADR-0058 §3: the button of an action, [data-shortcut="<id>"], where it can be used now, and
// what a shortcut does on it.
const layers = '[role="dialog"], [role="menu"], [aria-modal="true"]';
const off = ':disabled, [aria-disabled="true"], [inert], [inert] *';
const noBox = ["button", "submit", "reset", "image", "file", "checkbox", "radio", "color", "range"];
const box = `input${noBox.map((type) => `:not([type="${type}"])`).join("")}, textarea, select, [contenteditable]`;

const isVisible = (element: Element): boolean => element.checkVisibility({ visibilityProperty: true });

// The window on top, the last one open; none: null.
export const openWindow = (): Element | null =>
  [...document.querySelectorAll(layers)].filter(isVisible).at(-1) ?? null;

export const buttonOf = (id: string, within: Element): HTMLElement | null =>
  [...within.querySelectorAll<HTMLElement>(`[data-shortcut="${id}"]`)].find(
    (button) => isVisible(button) && !button.matches(off),
  ) ?? null;

// A box gets the cursor; so does a button that does something with neither undo nor confirmation, for Enter to do it
// (RF-TE-24). Any other button, the click.
export const useButton = (button: HTMLElement, isOnlyFocus: boolean): void => {
  if (isOnlyFocus || button.matches(`${box}, [data-shortcut-ask]`)) button.focus();
  else button.click();
};

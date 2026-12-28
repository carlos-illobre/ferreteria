// RF-TE-23: a click takes the cursor out of the box, and the box then keeps what was typed. A shortcut takes it out and
// puts it back, so the box keeps it, once, before anything else is done. What is searched is kept as it is typed.
const keeps = 'input:not([type="search"], [role="combobox"]), textarea, select';

export const keepTyped = (): void => {
  const box = document.activeElement;
  if (!(box instanceof HTMLElement) || !box.matches(keeps)) return;
  box.blur();
  box.focus({ preventScroll: true });
};

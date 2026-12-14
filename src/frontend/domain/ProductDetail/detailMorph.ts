import { viewTransition } from "@lib/motion/viewTransition";

// The product's name that opened its data: the title goes back into it (T3: added to the mockup's motion).
let opener: Element | null = null;

const title = (): Element | null => document.querySelector("[data-product-name]");
const back = (): Element | null => (opener?.isConnected ? opener : null);

// The tapped name flies to the title of «Producto» while the window comes in; opened from elsewhere
// (null), the window plays its own entrance.
const open = (from: Element | null, show: () => void): void => {
  opener = from;
  if (from) viewTransition(show, { types: ["detail"], morph: { from: () => from, to: title } });
  else show();
};

// Closing «Producto», the title flies back into the name it came from.
const close = (hide: () => void): void => {
  if (back()) viewTransition(hide, { types: ["detail"], morph: { from: title, to: back } });
  else hide();
};

export const detailMorph = { open, close };

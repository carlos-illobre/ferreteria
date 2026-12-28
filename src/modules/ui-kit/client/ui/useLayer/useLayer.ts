// The open windows and menus: Esc closes the top one; under a gate, none.
import { useLayoutEffect, useRef } from "preact/hooks";

interface Layer {
  close: () => void;
  isGate: boolean;
}

// Open layers (dialog, sheet, popover, menu), newest last: Esc closes only the top one. A gate is over all of them, also
// over one that opened after it.
const stack: Layer[] = [];

document.addEventListener("keydown", (event) => {
  const top = stack.findLast(({ isGate }) => isGate) ?? stack.at(-1);
  if (event.key !== "Escape" || !top) return;
  event.preventDefault();
  top.close();
});

export const useLayer = (onClose: () => void, { isGate = false } = {}): void => {
  const latest = useRef(onClose);
  latest.current = onClose;
  // Layout effect: registered before the browser paints, so an Esc right after opening is not lost.
  useLayoutEffect(() => {
    const layer = { close: (): void => latest.current(), isGate };
    stack.push(layer);
    return () => {
      stack.splice(stack.indexOf(layer), 1);
    };
  }, []);
};

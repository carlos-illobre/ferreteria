import { useEffect, useRef } from "preact/hooks";

// Open layers (dialog, sheet, popover, menu), newest last: Esc closes only the top one.
const stack: (() => void)[] = [];

document.addEventListener("keydown", (event) => {
  const closeTop = stack.at(-1);
  if (event.key !== "Escape" || !closeTop) return;
  event.preventDefault();
  closeTop();
});

export const useLayer = (onClose: () => void): void => {
  const latest = useRef(onClose);
  latest.current = onClose;
  useEffect(() => {
    const close = (): void => latest.current();
    stack.push(close);
    return () => {
      stack.splice(stack.indexOf(close), 1);
    };
  }, []);
};

// What a box has is selected when the cursor goes into it, as in a browser's address bar: what is typed takes its place. A second
// click puts the cursor where it is.
import type { RefObject } from "preact";
import { useLayoutEffect } from "preact/hooks";

export const useReplaced = (field: RefObject<HTMLInputElement | null>, isOn: boolean): void =>
  useLayoutEffect(() => {
    const box = field.current;
    if (!box || !isOn) return undefined;
    const onFocus = (): void => box.select();
    // The press that brings the cursor in would put it somewhere, and undo it.
    const onDown = (event: Event): void => {
      if (document.activeElement === box) return;
      event.preventDefault();
      box.focus();
    };
    const heard = Object.entries({ focus: onFocus, mousedown: onDown });
    for (const [name, hear] of heard) box.addEventListener(name, hear);
    return () => {
      for (const [name, hear] of heard) box.removeEventListener(name, hear);
    };
  }, [isOn]);

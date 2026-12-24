// The one way to put the cursor in a field when it shows up (or when isOn turns true); `delay` waits
// for a layer to settle (a sheet sliding in). Input and SearchField use it through hasFocus and focusDelay.
import type { RefObject } from "preact";
import { useEffect } from "preact/hooks";

export const useAutoFocus = (ref: RefObject<HTMLElement | null>, isOn: boolean, delay = 0): void => {
  useEffect(() => {
    if (!isOn) return undefined;
    if (!delay) return void ref.current?.focus();
    const timer = setTimeout(() => ref.current?.focus(), delay);
    return () => clearTimeout(timer);
  }, [isOn]);
};

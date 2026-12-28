// The computer's keys type the count, as the keypad does; Enter saves it (RNF-08).
import { useEffect } from "preact/hooks";
import type { CountStore } from "./CountContext";
import { ERASE } from "./typeKey";

const KEYS: Record<string, string> = { Backspace: ERASE, ",": ",", ".": "," };

// A shortcut of the browser, or of someone else, or a key someone already used.
const isTaken = (event: KeyboardEvent): boolean =>
  event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey;

// Nothing is typed into the count while a window is open or a field has the keys.
const isElsewhere = (count: CountStore, event: KeyboardEvent): boolean =>
  isTaken(event) ||
  (event.target as Element).closest("input, textarea, [role='dialog']") !== null ||
  document.querySelector("[role='dialog'], [role='menu']") !== null ||
  count.isScanning.value;

const keyOf = (event: KeyboardEvent): string | undefined =>
  /^[0-9]$/.test(event.key) ? event.key : KEYS[event.key];

const onKeyOf =
  (count: CountStore) =>
  (event: KeyboardEvent): void => {
    if (isElsewhere(count, event)) return;
    const key = keyOf(event);
    // Enter on a focused button is that button's.
    if (event.key === "Enter" && !(event.target as Element).closest("button")) count.save();
    else if (key) count.press(key);
  };

export const useCountKeys = (count: CountStore | null, isPhone: boolean): void => {
  useEffect(() => {
    if (!count || isPhone) return;
    const onKey = onKeyOf(count);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [count, isPhone]);
};

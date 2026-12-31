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

// RF-TE-14: three characters less than 50 ms apart are a barcode reader's that types, not a person's: the count goes back
// to what it was before them, and the rest of the code is not written. Tells whether the key is one of those.
const createScanGuard = (count: CountStore): ((event: KeyboardEvent) => boolean) => {
  let lastAt = 0;
  let run = 0;
  let before = { typed: "", isPadSaved: false };
  const follow = (timeStamp: number): void => {
    run = timeStamp - lastAt < 50 ? run + 1 : 1;
    lastAt = timeStamp;
    if (run === 1) before = { typed: count.typed.value, isPadSaved: count.isPadSaved.value };
  };
  return ({ key, repeat, timeStamp }) => {
    if (key.length !== 1 || repeat) return false;
    follow(timeStamp);
    if (run < 3) return false;
    count.typed.value = before.typed;
    count.isPadSaved.value = before.isPadSaved;
    return true;
  };
};

const write = (count: CountStore, event: KeyboardEvent): void => {
  const key = keyOf(event);
  // Enter on a focused button is that button's.
  if (event.key === "Enter" && !(event.target as Element).closest("button")) return count.save();
  if (!key) return;
  // Used: with something marked by the arrows, it does not go to the search box too (RF-TE-11).
  event.preventDefault();
  count.press(key);
};

const onKeyOf = (count: CountStore): ((event: KeyboardEvent) => void) => {
  const isScan = createScanGuard(count);
  return (event) => {
    if (isElsewhere(count, event)) return;
    if (isScan(event)) event.preventDefault();
    else write(count, event);
  };
};

export const useCountKeys = (count: CountStore | null, isPhone: boolean): void => {
  useEffect(() => {
    if (!count || isPhone) return;
    const onKey = onKeyOf(count);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [count, isPhone]);
};

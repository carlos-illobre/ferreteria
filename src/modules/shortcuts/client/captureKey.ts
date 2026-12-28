// RF-TE-26, ADR-0058 §3: waits for the new key of an action, for the host's screen. Meanwhile the shortcuts are off and
// the page gets no key. One key and it ends, chosen or not: to wait for another, ask again.
import { whyNotAllowed, type WhyNot } from "../shared/allowed";
import { comboOf } from "../shared/combo";
import { startWait } from "./capturing";

export interface CapturedKey {
  // "Alt+K"; Esc is "Escape": the host leaves the action as it was.
  keys: string;
  // Why it cannot be chosen; null: it can.
  why: WhyNot | null;
}

const companions = ["Alt", "AltGraph", "Control", "Shift", "Meta"];

const nothing = (): boolean => false;

// Returns how to stop waiting. isForPage: the keys the page gets meanwhile (Tab and Enter, to reach a button).
export const captureKey = (
  onKey: (key: CapturedKey) => void,
  isForPage: (keys: string) => boolean = nothing,
): (() => void) => {
  const { signal, end } = startWait();
  const onKeyDown = (event: KeyboardEvent): void => {
    const keys = comboOf(event);
    if (isForPage(keys)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // A repeat is of the key that started the wait.
    if (event.repeat || companions.includes(event.key)) return;
    end();
    onKey({ keys, why: whyNotAllowed(keys) });
  };
  addEventListener("keydown", onKeyDown, { capture: true, signal });
  return end;
};

// CU-24 RF-TE-26 (ADR-0058 §5): the keys the signed-in person changed, as the screen that changes them and the keyboard
// read them. The device keeps a copy, so they work from the start and without network; it goes when somebody else comes
// in or the person leaves (RF-US-31).
import { signal } from "@preact/signals";
import { canBeChosen } from "@modules/shortcuts/shared/canBeChosen";
import type { Choice } from "@modules/shortcuts/shared/types";
import { localValue } from "@modules/ui-kit/client/storage/localValue";

const KEY = "ferrebress-shortcuts";

export const myShortcuts = signal<Choice[]>([]);

// The same keys again are no change: the keyboard would start again for nothing.
const use = (choices: Choice[]): void => {
  if (JSON.stringify(choices) !== JSON.stringify(myShortcuts.peek())) myShortcuts.value = choices;
};

export const keepShortcuts = (choices: Choice[]): void => {
  use(choices);
  localValue.write(KEY, JSON.stringify(choices));
};

export const forgetShortcuts = (): void => {
  use([]);
  localValue.write(KEY, null);
};

const isKey = (keys: unknown): boolean => keys === null || (typeof keys === "string" && canBeChosen(keys));

const isChoice = (read: Partial<Choice> | null): boolean =>
  typeof read?.action === "string" && isKey(read.keys);

// What the device kept, only with keys that can be chosen; nothing, or something broken, leaves the factory's.
export const readKeptShortcuts = (): void => {
  try {
    const kept: unknown = JSON.parse(localValue.read(KEY) ?? "[]");
    if (Array.isArray(kept)) use(kept.filter(isChoice) as Choice[]);
  } catch {
    // Broken: the server's come later.
  }
};

// CU-24 RF-TE-26 (ADR-0058 §5): the keys the signed-in person changed, as the screen that changes them and the keyboard
// read them. The device keeps a copy, so they work from the start and without network; it goes when somebody else comes
// in or the person leaves (RF-US-31).
import { signal } from "@preact/signals";
import type { Choice } from "@modules/shortcuts/shared/types";
import { localValue } from "@modules/ui-kit/client/storage/localValue";

const KEY = "ferrebress-shortcuts";

export const myShortcuts = signal<Choice[]>([]);

export const keepShortcuts = (choices: Choice[]): void => {
  myShortcuts.value = choices;
  localValue.write(KEY, JSON.stringify(choices));
};

export const forgetShortcuts = (): void => {
  myShortcuts.value = [];
  localValue.write(KEY, null);
};

const isChoice = (read: Partial<Choice> | null): boolean =>
  typeof read?.action === "string" && (read.keys === null || typeof read.keys === "string");

// What the device kept; nothing, or something broken, leaves the factory's keys.
export const readKeptShortcuts = (): void => {
  try {
    const kept: unknown = JSON.parse(localValue.read(KEY) ?? "[]");
    if (Array.isArray(kept) && kept.every(isChoice)) myShortcuts.value = kept as Choice[];
  } catch {
    // Broken: the server's come later.
  }
};

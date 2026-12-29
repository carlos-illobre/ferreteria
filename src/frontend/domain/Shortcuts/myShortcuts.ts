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

// The changes made on this page, and the last of them the server has: until it has them all, what the person sees is newer
// than anything it may answer.
let changes = 0;
let saved = 0;
// Whose they are: another one from each time somebody leaves.
let person = 0;

export const changeShortcuts = (choices: Choice[]): void => {
  changes += 1;
  keepShortcuts(choices);
};

// One save after the other, each of the whole list as it is when its turn comes: none arrives over a later one. One whose
// person left meanwhile is not sent: it would go in the name of whoever came in next.
let turn: Promise<unknown> = Promise.resolve();
export const saveChanges = (save: (choices: Choice[]) => Promise<unknown>): Promise<void> => {
  const whose = person;
  const send = async (): Promise<void> => {
    if (whose !== person) return;
    const sent = changes;
    await save(myShortcuts.peek());
    saved = Math.max(saved, sent);
  };
  const own = turn.then(send);
  turn = own.catch(() => undefined);
  return own;
};

// What the server has, unless the person changed something since it was asked or before without saving it. isTheirs: whether
// it is still the same person's.
export const takeShortcuts = async (
  ask: () => Promise<{ choices: Choice[] }>,
  isTheirs = (): boolean => true,
): Promise<void> => {
  const before = changes;
  const isSaved = saved === changes;
  const { choices } = await ask();
  if (isSaved && before === changes && isTheirs()) keepShortcuts(choices);
};

export const forgetShortcuts = (): void => {
  // What was on its way is nobody's.
  person += 1;
  changes += 1;
  saved = changes;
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

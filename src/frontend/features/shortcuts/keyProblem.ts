// CU-24 RF-TE-26 (P-25): why a key pressed does not stay: it cannot be chosen, or other actions have it.
import { type WhyNot } from "@modules/shortcuts/shared/allowed";
import { resolveKeymap } from "@modules/shortcuts/shared/keymap";
import { clashOf, swapKeys } from "@modules/shortcuts/shared/swapKeys";
import type { ShortcutsData } from "./createShortcuts";

export interface TakenKey {
  keys: string;
  // The actions that have it.
  names: readonly string[];
  // One of them would be left without any: the one waiting has none to give, or it would clash there.
  isLeftWithout: boolean;
}

export type KeyProblem = { keys: string; why: WhyNot } | TakenKey;

export const isTaken = (problem: KeyProblem | null | undefined): problem is TakenKey =>
  problem !== null && problem !== undefined && "names" in problem;

export const takenKey = (
  { table, choices }: Pick<ShortcutsData, "table" | "choices">,
  asked: { action: string; keys: string },
): TakenKey | null => {
  const others = clashOf(table, choices.value, asked);
  if (!others.length) return null;
  const after = resolveKeymap(table, swapKeys(table, choices.value, asked));
  return {
    keys: asked.keys,
    names: others.map(({ name }) => name),
    isLeftWithout: others.some(({ id }) => after[id] === null),
  };
};

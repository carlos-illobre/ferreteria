// CU-24: the mock backend of «Atajos de teclado» (ADR-0046), answered in memory: nobody changed a key yet.
import type { Shortcuts } from "@shared/settings/types";

let saved: Shortcuts = { choices: [] };

export const getShortcuts = async (): Promise<Shortcuts> => saved;

export const saveShortcuts = async (shortcuts: Shortcuts): Promise<Shortcuts> => {
  saved = shortcuts;
  return saved;
};

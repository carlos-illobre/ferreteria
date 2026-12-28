// CU-24 (P-25): the search finds an action by its name or by its key: «alt + p», or a letter alone, is the key.
import { hasWords } from "@modules/es-ar/shared/hasWords";

export const isShortcutFound = (
  query: string,
  { name, keys }: { name: string; keys: string | null },
): boolean => {
  const typed = query.trim().toLowerCase();
  // Still writing it: «alt», «alt +».
  if (/^alt[\s+]*$/.test(typed)) return keys !== null;
  const letter = /^(?:alt[\s+]*)?([^\s+])$/.exec(typed)?.[1];
  return letter === undefined ? hasWords(name, query) : keys?.toLowerCase() === `alt+${letter}`;
};

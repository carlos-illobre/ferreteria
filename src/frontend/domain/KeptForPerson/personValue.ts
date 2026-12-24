// RNF-29 RF-GE-04 (S6 UI-2, UI-4): what this tab keeps for a person (the sale in progress, the unsaved drawing, a
// change of power waiting for Google) carries whose it is. It comes back only to that same person, once the server
// said who is in: another account never reads it, and it is forgotten. With nobody in (before the server answered,
// after «Salir») nothing is written, only forgotten. Like sessionValue: this tab only.
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { whoIsIn } from "./whoIsIn";

interface Kept {
  who: string;
  value: string;
}

const isKept = (read: unknown): read is Kept =>
  typeof (read as Partial<Kept> | null)?.who === "string" &&
  typeof (read as Partial<Kept>).value === "string";

// What the tab kept, with whose it is; something kept without it, or broken, is nobody's: it is forgotten.
const keptOf = (key: string): Kept | null => {
  let read: unknown = null;
  try {
    read = JSON.parse(sessionValue.read(key) ?? "null");
  } catch {
    // Broken: forgotten below.
  }
  if (isKept(read)) return read;
  sessionValue.write(key, null);
  return null;
};

export const personValue = {
  // null: nothing kept for whoever is in (or nobody is known to be in yet).
  read: (key: string): string | null => {
    const who = whoIsIn.peek();
    const kept = keptOf(key);
    if (who === null || kept === null) return null;
    if (kept.who === who) return kept.value;
    sessionValue.write(key, null);
    return null;
  },
  // null forgets it.
  // Read with peek: a screen's effect that keeps something must not run again (and keep it for the next one) when
  // someone else comes in.
  write: (key: string, value: string | null): void => {
    const who = whoIsIn.peek();
    if (value === null) sessionValue.write(key, null);
    else if (who !== null) sessionValue.write(key, JSON.stringify({ who, value }));
  },
};

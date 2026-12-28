// RF-TE-26 (ADR-0058 §5): the person's keys on this computer: the device's copy at once, and the server's as soon as it
// says who is in. Without an answer the copy stays.
import { effect } from "@preact/signals";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { keepShortcuts, readKeptShortcuts } from "@domain/Shortcuts/myShortcuts";
import { getShortcuts } from "@features/shortcuts/api";

const load = async (who: string): Promise<void> => {
  const { choices } = await getShortcuts();
  if (whoIsIn.peek() === who) keepShortcuts(choices);
};

// Returns how to stop.
export const followShortcuts = (): (() => void) => {
  readKeptShortcuts();
  return effect(() => {
    if (whoIsIn.value !== null) void load(whoIsIn.value).catch(() => undefined);
  });
};

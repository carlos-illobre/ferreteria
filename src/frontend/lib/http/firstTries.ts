// The actions not saved yet, by their Idempotency-Key. RF-AU-06 (ADR-0050 §4): the instant each was first tried, so a
// retry with the same key (a charge that waited for the connection, RF-GE-03) still says when the person did it. S11
// NEW-13: and whose it is, from the moment it is done, so a retry never goes in another account's name. Forgotten once
// saved.
import { httpSettings } from "./httpSettings";

const instants = new Map<string, string>();
const owners = new Map<string, string>();

export const firstTries = {
  of: (key: string): string => {
    const at = instants.get(key) ?? new Date().toISOString();
    instants.set(key, at);
    return at;
  },
  // null: the page does not know who is in yet; undefined: nobody. Neither stays with it: it is of whoever turns out to be
  // in, once known (S11 NEW-19).
  whose: (key: string): string | null | undefined => {
    const who = owners.get(key) ?? httpSettings.whoActs();
    if (who) owners.set(key, who);
    return who;
  },
  forget: (key: string): void => {
    instants.delete(key);
    owners.delete(key);
  },
};

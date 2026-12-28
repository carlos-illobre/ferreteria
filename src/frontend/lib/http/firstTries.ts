// The actions not saved yet, by their Idempotency-Key. RF-AU-06 (ADR-0050 §4): the instant each was first tried, so a
// retry with the same key (a charge that waited for the connection, RF-GE-03) still says when the person did it. S11
// NEW-13: and whose it is, from the moment it is done, so a retry never goes in another account's name. Forgotten once
// saved.
import { httpSettings } from "./httpSettings";

const instants = new Map<string, string>();
const owners = new Map<string, string | null>();

export const firstTries = {
  of: (key: string): string => {
    const at = instants.get(key) ?? new Date().toISOString();
    instants.set(key, at);
    return at;
  },
  // null: the page does not know who is in yet.
  whose: (key: string): string | null => {
    const kept = owners.get(key);
    const who = kept === undefined ? httpSettings.whoActs() : kept;
    owners.set(key, who);
    return who;
  },
  forget: (key: string): void => {
    instants.delete(key);
    owners.delete(key);
  },
};

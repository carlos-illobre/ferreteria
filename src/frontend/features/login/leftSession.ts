// RNF-29 CU-01 (S11 NEW-4): the session the person left with «Salir», which the server may not have closed yet (slow, or no
// network): no tab of this browser goes back in with it (app/accountNow.ts). By its ref, which names it and opens nothing
// (ADR-0050 §4): a new session has another. If the app did not know yet who was in (S11 NEW-6), it is whichever answers
// next, until it is closed or somebody signs in.
import { localValue } from "@modules/ui-kit/client/storage/localValue";

const KEY = "ferrebress-left-session";
const ANY = "any";
// A session from before refs has none: they share this one until the last of them expires.
const UNNAMED = "unnamed";

const comeBack = (): void => localValue.write(KEY, null);

export const leftSession = {
  // undefined: nobody was known to be in.
  leave: (ref: string | null | undefined): void =>
    localValue.write(KEY, ref === undefined ? ANY : (ref ?? UNNAMED)),
  isIt: (ref: string | null): boolean => [ANY, ref ?? UNNAMED].includes(localValue.read(KEY) ?? ""),
  // Closed on the server: whichever answers from now on is another.
  closed: (): void => {
    if (localValue.read(KEY) === ANY) comeBack();
  },
  // Somebody signed in, maybe with that same session (the phone's fingerprint of the day).
  comeBack,
};

// RNF-29 CU-01 (S11 NEW-4): the session the person left with «Salir», which the server may not have closed yet (slow, or no
// network): no tab of this browser goes back in with it (app/accountNow.ts). By its ref, which names it and opens nothing
// (ADR-0050 §4): a new session has another. If the app did not know yet who was in (S11 NEW-6), it is whichever answers
// next, until it is closed or somebody signs in.
import { googleResult } from "@modules/signin/shared/googleResult";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";

const KEY = "ferrebress-left-session";
const ANY = "any";
// A session from before refs has none: they share this one until the last of them expires.
const UNNAMED = "unnamed";
// This tab went to Google to sign in.
const TO_GOOGLE = "ferrebress-to-google";

const comeBack = (): void => localValue.write(KEY, null);
let isInHere = false;

export const leftSession = {
  // undefined: nobody was known to be in.
  leave: (ref: string | null | undefined): void =>
    localValue.write(KEY, ref === undefined ? ANY : (ref ?? UNNAMED)),
  isIt: (ref: string | null): boolean => [ANY, ref ?? UNNAMED].includes(localValue.read(KEY) ?? ""),
  // The one left, to close it: its ref, or null when it has none known; null when there is none.
  which: (): { ref: string | null } | null => {
    const kept = localValue.read(KEY);
    if (kept === null) return null;
    return { ref: [ANY, UNNAMED].includes(kept) ? null : kept };
  },
  // Closed on the server: whichever answers from now on is another.
  closed: (): void => {
    if (localValue.read(KEY) === ANY) comeBack();
  },
  // Somebody signed in, maybe with that same session (the phone's fingerprint of the day).
  comeBack: (): void => {
    isInHere = true;
    comeBack();
  },
  // On this page, open since before they did: not one that opened back from Google.
  hasComeBackHere: (): boolean => isInHere,
  toGoogle: (): void => sessionValue.write(TO_GOOGLE, "1"),
  // A page that opens: back from the Google this tab went to, the session is a new one. The address alone says nothing:
  // anyone can type it (S11 NEW-17).
  fromGoogle: (search: string): void => {
    const hasGone = sessionValue.read(TO_GOOGLE) !== null;
    sessionValue.write(TO_GOOGLE, null);
    if (hasGone && googleResult(Object.fromEntries(new URLSearchParams(search))) === "in") comeBack();
  },
};

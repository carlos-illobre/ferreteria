// RNF-29 CU-01 (S11 NEW-4): the session the person left with «Salir», which the server may not have closed yet (slow, or no
// network): no tab of this browser goes back in with it (app/accountNow.ts). By its ref, which names it and opens nothing
// (ADR-0050 §4); a new session has another, so nothing has to clear it. Only the phone's fingerprint of the day goes back in
// with the same session: the person is in again.
import { localValue } from "@modules/ui-kit/client/storage/localValue";

const KEY = "ferrebress-left-session";
// A session from before refs has none: they share this one until the last of them expires.
const UNNAMED = "unnamed";

export const leftSession = {
  leave: (ref: string | null): void => localValue.write(KEY, ref ?? UNNAMED),
  isIt: (ref: string | null): boolean => localValue.read(KEY) === (ref ?? UNNAMED),
  comeBack: (): void => localValue.write(KEY, null),
};

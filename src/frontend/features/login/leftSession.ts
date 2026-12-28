// RNF-29 CU-01 (S11 NEW-4): the session the person left with «Salir», which the server may not have closed yet (slow, or no
// network): no tab of this browser goes back in with it (app/accountNow.ts). By its ref, which names it and opens nothing
// (ADR-0050 §4); a new session has another, so nothing has to clear it. Only the phone's fingerprint of the day goes back in
// with the same session: the person is in again.
import { localValue } from "@modules/ui-kit/client/storage/localValue";

const KEY = "ferrebress-left-session";

export const leftSession = {
  leave: (ref: string | null): void => localValue.write(KEY, ref),
  isIt: (ref: string | null): boolean => ref !== null && localValue.read(KEY) === ref,
  comeBack: (): void => localValue.write(KEY, null),
};

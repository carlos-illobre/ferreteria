// CU-01 «la primera vez en este celular»: whether this phone already registered its fingerprint, and which passkey it is.
// Kept on the device: the server knows the user's passkeys, not which phone holds each one. The passkey's id is no
// secret; with it the phone goes straight to the fingerprint, also when nobody is signed in (RF-US-02).
import { localValue } from "@modules/ui-kit/client/storage/localValue";

const KEY = "login-fingerprint";
// A phone from before the id was kept: it has one, and which is not known.
const HERE = "here";

export const fingerprintMark = {
  isHere: (): boolean => Boolean(localValue.read(KEY)),
  id: (): string | null => {
    const kept = localValue.read(KEY);
    return kept === HERE ? null : kept;
  },
  set: (passkeyId: string): void => localValue.write(KEY, passkeyId),
  // The phone turned out not to have it any more: registering it is offered again.
  forget: (): void => localValue.write(KEY, null),
};

// CU-01 «la primera vez en este celular»: whether this phone already registered its fingerprint. Kept on the
// device: the server knows the user's passkeys, not which phone holds each one.
import { localValue } from "@modules/ui-kit/client/storage/localValue";

const KEY = "login-fingerprint";

export const fingerprintMark = {
  isHere: (): boolean => localValue.read(KEY) === "here",
  set: (): void => localValue.write(KEY, "here"),
};

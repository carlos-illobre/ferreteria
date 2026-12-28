// How many good fingerprints one account put, or registered, in the last few minutes (S11 SRV-1, SRV-6): each leaves something saved (a
// passkey, a session, an entry of the host's audit), so past fingerprintsPerAccount one more is refused as too many
// attempts, before saving anything. In the process's memory, without timers: each fingerprintMinutes start from nothing, so nobody waits longer.
import type { Context } from "hono";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";

export interface GoodFingerprints<E extends SigninEnv> {
  add: (c: Context<E>, userId: string) => void;
}

export const createGoodFingerprints = <E extends SigninEnv>({
  clockOf,
  limits,
}: Pick<SigninSetup<E>, "clockOf" | "limits">): GoodFingerprints<E> => {
  const windowMs = limits.fingerprintMinutes * 60_000;
  let current = 0;
  let put = new Map<string, number>();
  return {
    add: (c, userId) => {
      const window = Math.floor(clockOf(c).getTime() / windowMs);
      if (window !== current) put = new Map();
      current = window;
      const count = (put.get(userId) ?? 0) + 1;
      put.set(userId, count);
      if (count > limits.fingerprintsPerAccount)
        throw new SigninError(429, "too_many_attempts", "Too many attempts: wait a while.");
    },
  };
};

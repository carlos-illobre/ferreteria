// How many good fingerprints one account put, or registered, this hour (S11 SRV-1): each leaves something saved (a
// passkey, a session, an entry of the host's audit), so past fingerprintsPerAccountHour one more is refused as too many
// attempts, before saving anything. In the process's memory, without timers: a new hour starts from nothing.
import type { Context } from "hono";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";

const hourMs = 3_600_000;

export interface GoodFingerprints<E extends SigninEnv> {
  add: (c: Context<E>, userId: string) => void;
}

export const createGoodFingerprints = <E extends SigninEnv>({
  clockOf,
  limits,
}: Pick<SigninSetup<E>, "clockOf" | "limits">): GoodFingerprints<E> => {
  let hour = 0;
  let put = new Map<string, number>();
  return {
    add: (c, userId) => {
      const now = Math.floor(clockOf(c).getTime() / hourMs);
      if (now !== hour) put = new Map();
      hour = now;
      const count = (put.get(userId) ?? 0) + 1;
      put.set(userId, count);
      if (count > limits.fingerprintsPerAccountHour)
        throw new SigninError(429, "too_many_attempts", "Too many attempts: wait a while.");
    },
  };
};

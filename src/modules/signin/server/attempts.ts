// The limit of failed sign-in attempts per IP (ADR-0031 §8, ADR-0043 §5): after signInFailures in
// signInFailureMinutes (the host's limits) the sign-in operations refuse that address until the window ends. Only
// failures count: a shop's users share one IP. Kept in the process's memory, so a restart resets it (ADR-0043,
// accepted). The address: the host's clientIpOf. The window is of time that really passed (elapsedMsOf): a clock that
// jumps neither lets an address out early nor keeps it blocked (S11).
import type { Context } from "hono";
import type { SigninEnv, SigninSetup } from "./signinSetup";

// Past this many addresses, the ones whose window ended are forgotten.
const pruneAt = 1000;

interface Failures {
  count: number;
  since: number;
}

export interface Attempts<E extends SigninEnv> {
  isBlocked: (c: Context<E>) => boolean;
  fail: (c: Context<E>) => void;
}

export const createAttempts = <E extends SigninEnv>(setup: SigninSetup<E>): Attempts<E> => {
  const windowMs = setup.limits.signInFailureMinutes * 60 * 1000;
  const failures = new Map<string, Failures>();
  const liveEntry = (ip: string, now: number): Failures | undefined => {
    const entry = failures.get(ip);
    return entry && now - entry.since < windowMs ? entry : undefined;
  };
  const prune = (now: number): void => {
    for (const [ip, entry] of failures) if (now - entry.since >= windowMs) failures.delete(ip);
  };
  return {
    isBlocked: (c) =>
      (liveEntry(setup.clientIpOf(c), setup.elapsedMsOf(c))?.count ?? 0) >= setup.limits.signInFailures,
    fail: (c) => {
      const ip = setup.clientIpOf(c);
      const now = setup.elapsedMsOf(c);
      if (failures.size >= pruneAt) prune(now);
      const entry = liveEntry(ip, now);
      failures.set(ip, entry ? { count: entry.count + 1, since: entry.since } : { count: 1, since: now });
    },
  };
};

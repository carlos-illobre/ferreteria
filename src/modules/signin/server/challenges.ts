// The WebAuthn challenges waiting for their answer (ADR-0031 §3): each one is used once and lasts
// passkeyChallengeMinutes (the host's limits), so a fingerprint answer cannot be replayed. In the process's memory: a
// restart in between only asks to try again.
import type { SigninLimits } from "./signinSetup";
import { stillLasts } from "./stillLasts";

export interface Challenges {
  put: (key: string, challenge: string, now: Date) => void;
  // The challenge, once; undefined if none was asked or it expired.
  take: (key: string, now: Date) => string | undefined;
}

export const createChallenges = ({ passkeyChallengeMinutes }: SigninLimits): Challenges => {
  const lastsMs = passkeyChallengeMinutes * 60 * 1000;
  const waiting = new Map<string, { challenge: string; until: number }>();
  return {
    put: (key, challenge, now) => {
      for (const [old, entry] of waiting) if (!stillLasts(entry.until, lastsMs, now)) waiting.delete(old);
      waiting.set(key, { challenge, until: now.getTime() + lastsMs });
    },
    take: (key, now) => {
      const entry = waiting.get(key);
      waiting.delete(key);
      return entry && stillLasts(entry.until, lastsMs, now) ? entry.challenge : undefined;
    },
  };
};

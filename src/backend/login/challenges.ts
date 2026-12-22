// The WebAuthn challenges waiting for their answer (ADR-0031 §3): each one is used once and lasts
// passkeyChallengeMinutes (securityLimits), so a fingerprint answer cannot be replayed. In the instance's memory: a
// deploy in between only asks to try again.
import { securityLimits } from "@shared/security/securityLimits";

const lastsMs = securityLimits.passkeyChallengeMinutes * 60 * 1000;

const waiting = new Map<string, { challenge: string; until: number }>();

export const challenges = {
  put: (key: string, challenge: string, now: Date): void => {
    for (const [old, entry] of waiting) if (entry.until <= now.getTime()) waiting.delete(old);
    waiting.set(key, { challenge, until: now.getTime() + lastsMs });
  },
  // The challenge, once; undefined if none was asked or it expired.
  take: (key: string, now: Date): string | undefined => {
    const entry = waiting.get(key);
    waiting.delete(key);
    return entry && entry.until > now.getTime() ? entry.challenge : undefined;
  },
};

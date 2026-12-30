// ADR-0063: what the page of the receipts waits for (a QR's code, the phone that read it, the challenge of a fingerprint): each serves once and lasts a while.
// Only hashes of what opens something are the keys. In this process's memory: a restart in between only asks to start again. Asked for without a
// session, so it has a most: past it the oldest goes.
import { hashToken } from "@modules/signin/server/hashToken";
import { stillLasts } from "@modules/signin/server/stillLasts";

export interface OnceMemory<T> {
  put: (key: string, value: T, now: Date) => void;
  // Once; undefined if there is none or it ran out.
  take: (key: string, now: Date) => T | undefined;
}

export const createOnceMemory = <T>({ lastsMs, most }: { lastsMs: number; most: number }): OnceMemory<T> => {
  const waiting = new Map<string, { value: T; until: number }>();
  return {
    put: (key, value, now) => {
      for (const [old, { until }] of waiting) if (!stillLasts(until, lastsMs, now)) waiting.delete(old);
      for (const oldest of [...waiting.keys()].slice(0, Math.max(0, waiting.size - most + 1)))
        waiting.delete(oldest);
      waiting.set(hashToken(key), { value, until: now.getTime() + lastsMs });
    },
    take: (key, now) => {
      const hash = hashToken(key);
      const entry = waiting.get(hash);
      waiting.delete(hash);
      return entry && stillLasts(entry.until, lastsMs, now) ? entry.value : undefined;
    },
  };
};

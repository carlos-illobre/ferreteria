// What the return from Google must match (ADR-0048 §3.1, ADR-0062 §2): kept on the server with the hash of the session that started it, for some minutes. The return
// takes it once: another session, a state already used or one past its minutes gets nothing. In memory: a restart only makes the person start again. Each
// connection has its own, so the state of one opens nothing of another.
import type { GoogleChecks } from "@modules/signin/server/google";

interface Kept extends GoogleChecks {
  tokenHash: string;
  expiresAt: number;
}

interface Asker {
  tokenHash: string;
  now: Date;
}

export interface GoogleReturnStates {
  keep: (checks: GoogleChecks, asker: Asker) => void;
  take: (state: string, asker: Asker) => GoogleChecks | undefined;
}

export const googleReturnStates = (minutes: number): GoogleReturnStates => {
  const lastsMs = minutes * 60 * 1000;
  // Nor one with more left than it ever lasts: a clock that was ahead then and is back (S11).
  const isOver = ({ expiresAt }: Kept, now: Date): boolean => {
    const left = expiresAt - now.getTime();
    return left <= 0 || left > lastsMs;
  };
  const kept = new Map<string, Kept>();
  return {
    // Starting one drops those past their minutes, so the map never grows with abandoned ones.
    keep: (checks, { tokenHash, now }) => {
      for (const [state, entry] of kept) if (isOver(entry, now)) kept.delete(state);
      kept.set(checks.state, { ...checks, tokenHash, expiresAt: now.getTime() + lastsMs });
    },
    // Gone once asked for, whoever asks.
    take: (state, { tokenHash, now }) => {
      const entry = kept.get(state);
      kept.delete(state);
      if (!entry || entry.tokenHash !== tokenHash || isOver(entry, now)) return undefined;
      return { state: entry.state, nonce: entry.nonce, verifier: entry.verifier };
    },
  };
};

// The state of «Conectar Google Drive» (ADR-0048 §3.1, RF-CF-08): what the return from Google must match, kept on the
// server with the hash of the session that started it, for driveConnectStateMinutes (securityLimits). The return
// takes it once: another session, a state already used or one past its minutes gets nothing. In memory, like the
// computer's QR codes: a restart only makes the owner start again.
import { securityLimits } from "@shared/security/securityLimits";

export interface DriveConnectChecks {
  state: string;
  nonce: string;
  verifier: string;
}

interface Kept extends DriveConnectChecks {
  tokenHash: string;
  expiresAt: number;
}

interface Asker {
  tokenHash: string;
  now: Date;
}

const lastsMs = securityLimits.driveConnectStateMinutes * 60 * 1000;
// Nor one with more left than it ever lasts: a clock that was ahead then and is back (S11).
const isOver = ({ expiresAt }: Kept, now: Date): boolean => {
  const left = expiresAt - now.getTime();
  return left <= 0 || left > lastsMs;
};
const kept = new Map<string, Kept>();

// Starting one drops those past their minutes, so the map never grows with abandoned ones.
const keep = (checks: DriveConnectChecks, { tokenHash, now }: Asker): void => {
  for (const [state, entry] of kept) if (isOver(entry, now)) kept.delete(state);
  kept.set(checks.state, { ...checks, tokenHash, expiresAt: now.getTime() + lastsMs });
};

// Gone once asked for, whoever asks.
const take = (state: string, { tokenHash, now }: Asker): DriveConnectChecks | undefined => {
  const entry = kept.get(state);
  kept.delete(state);
  if (!entry || entry.tokenHash !== tokenHash || isOver(entry, now)) return undefined;
  return { state: entry.state, nonce: entry.nonce, verifier: entry.verifier };
};

export const driveConnectStates = { keep, take };

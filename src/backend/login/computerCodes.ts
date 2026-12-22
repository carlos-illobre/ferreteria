// RF-US-02 (ADR-0031 §4, ADR-0030 §4): the computers' one-time codes, in this instance's memory like the challenges
// (a deploy in between only shows a new code). A code is a public id, in the QR, and a secret only the computer that
// asked for it has; only their hashes are kept. It lasts computerCodeSeconds (securityLimits) to be read and, once
// read, as long again for the fingerprint, which signs a challenge kept with the code; expiry compares instants, nothing is scheduled. The computer waits on its own request, without
// session, which learns only the steps of its own code. The phone that reads it learns which computer asked
// (ADR-0031 §4 step 2), so that its owner checks it is theirs before the fingerprint.
import { randomBytes } from "node:crypto";
import { SigninError } from "@modules/signin/server/signinError";
import { hashToken } from "@modules/signin/server/hashToken";
import { shopClock } from "@backend/app/shopClock";
import type { CodeComputer, CodeStep, CodeWait } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import { computerOf } from "./computerOf";

const lastsMs = securityLimits.computerCodeSeconds * 1000;
// ADR-0043 §5: a network holds at most computerCodesPerNetwork live codes (a shop's few computers, each renewing its own), so
// nobody without session can use up the codes of everyone; past maxCodes in all, nobody gets a new one until some
// expire: the memory stays bounded.
const { computerCodesPerNetwork: maxPerNetwork, computerCodesInAll: maxCodes } = securityLimits;

// The computer that asks for a code: its network (clientNetwork.ts) and its User-Agent.
interface CodeAsker {
  network: string;
  userAgent: string;
}

interface Code {
  secretHash: string;
  until: number;
  network: string;
  computer: Omit<CodeComputer, "isSameNetwork">;
  // The phone session (its token's hash) that read it: only that one approves it.
  readBy: string | null;
  // The challenge the phone that read it must sign to approve it (ADR-0031 §4): used once, it expires with the code.
  challenge: string | null;
  // Who approved it with the fingerprint: the computer goes in as them.
  userId: string | null;
  // The computer's waiting request, answered at the next step.
  waiter: ((step: CodeStep) => void) | null;
}

// By the hash of the code's id.
const codes = new Map<string, Code>();

const tell = (code: Code, step: CodeStep): void => {
  const waiter = code.waiter;
  code.waiter = null;
  waiter?.(step);
};

const prune = (now: number): void => {
  for (const [key, code] of codes) {
    if (code.until > now) continue;
    tell(code, "expired");
    codes.delete(key);
  }
};

const stepOf = (code: Code): CodeWait | "approved" => {
  if (code.userId) return "approved";
  return code.readBy ? "read" : "new";
};

const live = (code: Code | undefined, now: Date): Code | undefined =>
  code && code.until > now.getTime() ? code : undefined;

const gone = (): SigninError =>
  new SigninError(410, "code_expired", "The code no longer serves: scan the new one.");

const tooMany = (): SigninError => new SigninError(429, "too_many_codes", "Too many codes: wait a while.");

const checkRoom = (network: string): void => {
  const ofNetwork = [...codes.values()].filter((code) => code.network === network).length;
  if (codes.size >= maxCodes || ofNetwork >= maxPerNetwork) throw tooMany();
};

// The phone session that read a code, now.
export interface CodeReader {
  code: string;
  sessionHash: string;
  now: Date;
}

// A live code read by this phone session and not approved yet.
const readOf = ({ code, sessionHash, now }: CodeReader): Code => {
  const entry = live(codes.get(hashToken(code)), now);
  if (!entry || entry.readBy !== sessionHash || entry.userId) throw gone();
  return entry;
};

export const computerCodes = {
  issue: (now: Date, { network, userAgent }: CodeAsker): { code: string; secret: string } => {
    prune(now.getTime());
    checkRoom(network);
    const code = randomBytes(16).toString("base64url");
    const secret = randomBytes(32).toString("base64url");
    const entry = {
      secretHash: hashToken(secret),
      network,
      computer: { ...computerOf(userAgent), askedAt: shopClock(now) },
      readBy: null,
      challenge: null,
      userId: null,
      waiter: null,
    };
    codes.set(hashToken(code), { ...entry, until: now.getTime() + lastsMs });
    return { code, secret };
  },
  // The phone's session reads it: from now on only that session approves it, within computerCodeSeconds. It learns which
  // computer asked for it.
  read: ({ code, sessionHash, now }: CodeReader, network: string): CodeComputer => {
    const entry = live(codes.get(hashToken(code)), now);
    if (!entry || (entry.readBy ?? sessionHash) !== sessionHash || entry.userId) throw gone();
    entry.readBy = sessionHash;
    entry.until = now.getTime() + lastsMs;
    tell(entry, "read");
    return { ...entry.computer, isSameNetwork: entry.network === network };
  },
  // The challenge for the fingerprint that approves it, given only to the phone session that read it.
  ask: (reader: CodeReader, challenge: string): void => {
    readOf(reader).challenge = challenge;
  },
  // The challenge given, once (undefined when none was asked or it was already used).
  takeChallenge: (reader: CodeReader): string | undefined => {
    const entry = readOf(reader);
    const { challenge } = entry;
    entry.challenge = null;
    return challenge ?? undefined;
  },
  // The fingerprint answered the challenge: the computer can go in as this user.
  approve: (reader: CodeReader, userId: string): void => {
    const entry = readOf(reader);
    entry.userId = userId;
    tell(entry, "approved");
  },
  // The computer's next step after the one it knows; it waits while nothing happens.
  wait: (secret: string, after: CodeWait, now: Date): Promise<CodeStep> => {
    const entry = live(
      [...codes.values()].find((code) => code.secretHash === hashToken(secret)),
      now,
    );
    const step = entry ? stepOf(entry) : "new";
    if (!entry || step !== after) return Promise.resolve(step === "new" ? "expired" : step);
    // A request this one replaces (the computer asked again) ends.
    tell(entry, "expired");
    return new Promise((resolve) => (entry.waiter = resolve));
  },
  // Once: the approved code is spent as the computer goes in; who approved it.
  take: (secret: string, now: Date): string => {
    const secretHash = hashToken(secret);
    const found = [...codes].find(([, code]) => code.secretHash === secretHash);
    const userId = found && live(found[1], now)?.userId;
    if (!found || !userId) throw gone();
    codes.delete(found[0]);
    return userId;
  },
};

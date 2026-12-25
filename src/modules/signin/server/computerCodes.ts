// RF-US-02 (ADR-0031 §4, ADR-0030 §4): the computers' one-time codes, in this instance's memory like the challenges
// (a deploy in between only shows a new code). A code is a public id, in the QR, and a secret only the computer that
// asked for it has; only their hashes are kept. It lasts computerCodeSeconds (the host's limits) to be read and, once
// read, as long again for the fingerprint, which signs a challenge kept with the code; expiry compares instants,
// nothing is scheduled. The computer waits on its own request, without session, which learns only the steps of its
// own code. The phone that reads it learns which computer asked (ADR-0031 §4 step 2), so that its owner checks it is
// theirs before the fingerprint. A code serves one purpose: to let a computer in, or to confirm who acts on the
// session that asked for it (RF-US-29, ADR-0047 §8), which only a phone of the same account reads; one never serves
// as the other. One memory per createSignin.
import { randomBytes } from "node:crypto";
import type { CodeComputer, CodePurpose, CodeStep, CodeWait } from "../shared/types";
import {
  codeGone,
  end,
  live,
  openFor,
  purposeOf,
  readOf,
  stepOf,
  tell,
  type Code,
  type CodeReader,
  type Codes,
  type CodeSession,
} from "./codeEntry";
import { checkRoom, makeRoom, prune } from "./codeRoom";
import { computerOf } from "./computerOf";
import { hashToken } from "./hashToken";
import { SigninError } from "./signinError";
import type { SigninLimits } from "./signinSetup";

type CodeSetup = Pick<Memory, "limits" | "timeTextOf">;
type NewCode = { code: string; secret: string };

// The computer that asks for a code: its network (clientNetwork.ts), its User-Agent and, to confirm, its session
// (null: to come in).
interface CodeAsker {
  network: string;
  userAgent: string;
  confirms: CodeSession | null;
}

const otherAccount = (): SigninError =>
  new SigninError(403, "code_of_other_account", "The code belongs to another account.");

// A createSignin's codes and the host's numbers and clock text they follow.
interface Memory {
  codes: Codes;
  limits: SigninLimits;
  timeTextOf: (now: Date) => string;
}

const lastsMs = ({ limits }: Memory): number => limits.computerCodeSeconds * 1000;

const issue = (memory: Memory, now: Date, { network, userAgent, confirms }: CodeAsker): NewCode => {
  prune(memory.codes, now.getTime());
  if (confirms) makeRoom(memory, confirms);
  else checkRoom(memory, network);
  const code = randomBytes(16).toString("base64url");
  const secret = randomBytes(32).toString("base64url");
  const entry = {
    secretHash: hashToken(secret),
    network,
    computer: {
      ...computerOf(userAgent),
      askedAt: memory.timeTextOf(now),
      purpose: purposeOf({ confirms }),
    },
    confirms,
    ended: null,
    readBy: null,
    challenge: null,
    userId: null,
    waiter: null,
  };
  memory.codes.set(hashToken(code), { ...entry, until: now.getTime() + lastsMs(memory) });
  return { code, secret };
};

// The phone's session reads it: from now on only that session approves it, within computerCodeSeconds. It learns
// which computer asked for it, and what for. A code to confirm read with another account ends there: neither that
// phone nor the next one approves it, and the computer says why.
const read = (memory: Memory, reader: CodeReader, network: string): CodeComputer => {
  const entry = openFor(memory.codes, reader);
  if (entry.confirms && entry.confirms.userId !== reader.userId) {
    end(entry, "otherAccount");
    throw otherAccount();
  }
  entry.readBy = reader.sessionHash;
  entry.until = reader.now.getTime() + lastsMs(memory);
  tell(entry, "read");
  return { ...entry.computer, isSameNetwork: entry.network === network };
};

// The challenge given, once (undefined when none was asked or it was already used).
const takeChallenge = (codes: Codes, reader: CodeReader): string | undefined => {
  const entry = readOf(codes, reader);
  const { challenge } = entry;
  entry.challenge = null;
  return challenge ?? undefined;
};

// The fingerprint answered this challenge (undefined: none was asked); the session it confirms (null: it lets a
// computer in).
export interface CodeApproval {
  challenge: string | undefined;
  confirms: CodeSession | null;
}

// The code this phone is about to approve for that purpose: its challenge, spent, and the session it confirms.
const takeFor = (codes: Codes, reader: CodeReader, purpose: CodePurpose): CodeApproval => {
  if (purposeOf(readOf(codes, reader)) !== purpose) throw codeGone();
  return { challenge: takeChallenge(codes, reader), confirms: readOf(codes, reader).confirms };
};

// RF-US-29: its owner did not ask to confirm anything.
const refuse = (codes: Codes, reader: CodeReader): void => {
  const entry = readOf(codes, reader);
  if (!entry.confirms) throw codeGone();
  end(entry, "refused");
};

// The computer's next step after the one it knows; it waits while nothing happens.
const wait = (
  codes: Codes,
  secret: string,
  { after, now }: { after: CodeWait; now: Date },
): Promise<CodeStep> => {
  const entry = live(
    [...codes.values()].find((code) => code.secretHash === hashToken(secret)),
    now,
  );
  const step = entry ? stepOf(entry) : "new";
  if (!entry || step !== after) return Promise.resolve(step === "new" ? "expired" : step);
  // A request this one replaces (the computer asked again) ends.
  tell(entry, "expired");
  return new Promise((resolve) => (entry.waiter = resolve));
};

// Approved, to come in: a code to confirm lets nobody in, whoever holds its secret.
const mayEnter = (code: Code | undefined): code is Code & { userId: string } =>
  Boolean(code?.userId) && !code?.confirms;

// Once: the approved code is spent as the computer goes in; who approved it.
const take = (codes: Codes, secret: string, now: Date): string => {
  const secretHash = hashToken(secret);
  const found = [...codes].find(([, code]) => code.secretHash === secretHash);
  const code = live(found?.[1], now);
  if (!found || !mayEnter(code)) throw codeGone();
  codes.delete(found[0]);
  return code.userId;
};

export interface ComputerCodes {
  issue: (now: Date, asker: CodeAsker) => NewCode;
  read: (reader: CodeReader, network: string) => CodeComputer;
  // The challenge for the fingerprint that approves it, given only to the phone session that read it.
  ask: (reader: CodeReader, challenge: string) => void;
  takeChallenge: (reader: CodeReader) => string | undefined;
  takeFor: (reader: CodeReader, purpose: CodePurpose) => CodeApproval;
  // The fingerprint answered the challenge: the computer can go in as this phone's user, or its session is confirmed.
  approve: (reader: CodeReader) => void;
  refuse: (reader: CodeReader) => void;
  wait: (secret: string, after: CodeWait, now: Date) => Promise<CodeStep>;
  take: (secret: string, now: Date) => string;
}

export const createComputerCodes = ({ limits, timeTextOf }: CodeSetup): ComputerCodes => {
  const memory: Memory = { codes: new Map(), limits, timeTextOf };
  const { codes } = memory;
  return {
    issue: (now, asker) => issue(memory, now, asker),
    read: (reader, network) => read(memory, reader, network),
    ask: (reader, challenge) => void (readOf(codes, reader).challenge = challenge),
    takeChallenge: (reader) => takeChallenge(codes, reader),
    takeFor: (reader, purpose) => takeFor(codes, reader, purpose),
    refuse: (reader) => refuse(codes, reader),
    approve: (reader) => {
      const entry = readOf(codes, reader);
      entry.userId = reader.userId;
      tell(entry, "approved");
    },
    wait: (secret, after, now) => wait(codes, secret, { after, now }),
    take: (secret, now) => take(codes, secret, now),
  };
};

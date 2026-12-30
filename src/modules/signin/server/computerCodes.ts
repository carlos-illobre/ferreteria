// RF-US-02 (ADR-0031 §4, ADR-0030 §4): the computers' one-time codes, in this instance's memory like the challenges
// (a deploy in between only shows a new code). A code is a public id, in the QR, and a secret only the computer that
// asked for it has; only their hashes are kept. It lasts computerCodeSeconds (the host's limits) to be read and, once
// read, as long again, for the fingerprint, which signs a challenge kept with the code; expiry compares instants,
// nothing is scheduled. Reading it takes no session and binds it to no phone: the first fingerprint of an authorized
// account decides, so whoever only sees the code can neither use it nor keep it from its owner. The computer waits on its own request, without session, which learns only the steps of its
// own code. The phone that reads it learns which computer asked (ADR-0031 §4 step 2). A code serves one purpose: to let a computer in, or to confirm who acts on the
// session that asked for it (RF-US-29, ADR-0047 §8), which only a fingerprint of the same account approves, or to connect
// a phone to a computer already in (RF-US-06), which lets no computer in; one never serves as another. One memory per createSignin.
import { randomBytes } from "node:crypto";
import type { CodeComputer, CodePurpose, CodeStep, CodeWait } from "../shared/types";
import {
  codeGone,
  end,
  live,
  openCode,
  stepOf,
  tell,
  type Code,
  type CodeAt,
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

// The computer that asks for a code: its network (clientNetwork.ts), its User-Agent, what for and, to confirm, its
// session.
interface CodeAsker {
  network: string;
  userAgent: string;
  purpose: CodePurpose;
  confirms: CodeSession | null;
}

// What a fingerprint says of the code it answers: what for, and the challenge it signed.
interface CodeAnswer {
  purpose: CodePurpose;
  answered: string;
}

// A createSignin's codes and the host's numbers and clock text they follow.
interface Memory {
  codes: Codes;
  limits: SigninLimits;
  timeTextOf: (now: Date) => string;
}

const lastsFrom = ({ limits }: Memory, now: Date): Pick<Code, "until" | "lastsMs"> => {
  const lastsMs = limits.computerCodeSeconds * 1000;
  return { until: now.getTime() + lastsMs, lastsMs };
};

const issue = (memory: Memory, now: Date, { network, userAgent, purpose, confirms }: CodeAsker): NewCode => {
  prune(memory.codes, now);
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
      purpose,
    },
    confirms,
    ended: null,
    isRead: false,
    userId: null,
    waiter: null,
  };
  memory.codes.set(hashToken(code), { ...entry, challenges: new Set(), ...lastsFrom(memory, now) });
  return { code, secret };
};

// A phone reads it: it learns which computer asked for it, and what for. The first time, the code lasts
// computerCodeSeconds more, for the fingerprint; reading it again gives no more time.
const read = (memory: Memory, at: CodeAt, network: string): CodeComputer => {
  const entry = openCode(memory.codes, at);
  if (!entry.isRead) {
    entry.isRead = true;
    entry.until = lastsFrom(memory, at.now).until;
    tell(entry, "read");
  }
  return { ...entry.computer, isSameNetwork: entry.network === network };
};

// One more challenge to approve it. Past challengesPerCode the oldest goes, so asking for more fills no memory, and a few
// phones may be asking at once without one spoiling the others.
const ask = ({ codes, limits }: Memory, at: CodeAt, challenge: string): void => {
  const { challenges } = openCode(codes, at);
  challenges.add(challenge);
  const [oldest] = challenges;
  if (oldest && challenges.size > limits.challengesPerCode) challenges.delete(oldest);
};

// The code a fingerprint is about to approve for that purpose, by the challenge it answers, which is spent here
// (undefined: this code gave no such challenge); and the session it confirms (null: it confirms none).
export interface CodeApproval {
  challenge: string | undefined;
  confirms: CodeSession | null;
}

const takeFor = (codes: Codes, at: CodeAt, { purpose, answered }: CodeAnswer): CodeApproval => {
  const entry = openCode(codes, at);
  if (entry.computer.purpose !== purpose) throw codeGone();
  return { challenge: entry.challenges.delete(answered) ? answered : undefined, confirms: entry.confirms };
};

// A code to confirm takes the account that is in on the computer: with another it ends there, and the computer says why.
const ofOtherAccount = (codes: Codes, at: CodeAt): SigninError => {
  end(openCode(codes, at), "otherAccount");
  return new SigninError(403, "code_of_other_account", "The code belongs to another account.");
};

// RF-US-29: whoever has it in front did not ask to confirm anything.
const refuse = (codes: Codes, at: CodeAt): void => {
  if (!openCode(codes, at).confirms) throw codeGone();
  end(openCode(codes, at), "refused");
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

// Approved, to come in: a code of any other purpose lets nobody in, whoever holds its secret.
const mayEnter = (code: Code | undefined): code is Code & { userId: string } =>
  Boolean(code?.userId) && code?.computer.purpose === "enter";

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
  read: (at: CodeAt, network: string) => CodeComputer;
  ask: (at: CodeAt, challenge: string) => void;
  takeFor: (at: CodeAt, answer: CodeAnswer) => CodeApproval;
  // Once: the computer can go in as this person, or its session is confirmed.
  approve: (at: CodeAt, userId: string) => void;
  // The code ends; the refusal to answer.
  ofOtherAccount: (at: CodeAt) => SigninError;
  refuse: (at: CodeAt) => void;
  wait: (secret: string, after: CodeWait, now: Date) => Promise<CodeStep>;
  take: (secret: string, now: Date) => string;
}

export const createComputerCodes = ({ limits, timeTextOf }: CodeSetup): ComputerCodes => {
  const memory: Memory = { codes: new Map(), limits, timeTextOf };
  const { codes } = memory;
  return {
    issue: (now, asker) => issue(memory, now, asker),
    read: (at, network) => read(memory, at, network),
    ask: (at, challenge) => ask(memory, at, challenge),
    takeFor: (at, answer) => takeFor(codes, at, answer),
    approve: (at, userId) => {
      const entry = openCode(codes, at);
      entry.userId = userId;
      tell(entry, "approved");
    },
    ofOtherAccount: (at) => ofOtherAccount(codes, at),
    refuse: (at) => refuse(codes, at),
    wait: (secret, after, now) => wait(codes, secret, { after, now }),
    take: (secret, now) => take(codes, secret, now),
  };
};

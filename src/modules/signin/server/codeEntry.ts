// One live code of a computer (RF-US-02, RF-US-29; ADR-0031 §4), as computerCodes.ts keeps it: what it is for, where it
// is, who may still approve it, and telling its waiting computer. The rules of asking, reading and approving are there.
import type { CodeComputer, CodePurpose, CodeStep, CodeWait } from "../shared/types";
import { hashToken } from "./hashToken";
import { SigninError } from "./signinError";

// The session that asks to confirm who acts on it, and whose it is.
export interface CodeSession {
  tokenHash: string;
  userId: string;
}

export interface Code {
  secretHash: string;
  until: number;
  network: string;
  computer: Omit<CodeComputer, "isSameNetwork">;
  confirms: CodeSession | null;
  // A code to confirm that no longer serves: its owner refused it, or a phone with another account read it.
  ended: "refused" | "otherAccount" | null;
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
export type Codes = Map<string, Code>;

export const tell = (code: Code, step: CodeStep): void => {
  const waiter = code.waiter;
  code.waiter = null;
  waiter?.(step);
};

export const stepOf = (code: Code): CodeWait | CodeStep => {
  if (code.ended) return code.ended;
  if (code.userId) return "approved";
  return code.readBy ? "read" : "new";
};

export const live = (code: Code | undefined, now: Date): Code | undefined =>
  code && code.until > now.getTime() ? code : undefined;

export const codeGone = (): SigninError =>
  new SigninError(410, "code_expired", "The code no longer serves: scan the new one.");

// The phone session that read a code, now.
export interface CodeReader {
  code: string;
  sessionHash: string;
  userId: string;
  now: Date;
}

const isOpen = (entry: Code): boolean => !entry.ended && !entry.userId;

// A live code still to approve, which this phone session read or may read.
export const openFor = (codes: Codes, { code, sessionHash, now }: CodeReader): Code => {
  const entry = live(codes.get(hashToken(code)), now);
  if (!entry || !isOpen(entry) || (entry.readBy ?? sessionHash) !== sessionHash) throw codeGone();
  return entry;
};

// A live code read by this phone session and not approved yet.
export const readOf = (codes: Codes, reader: CodeReader): Code => {
  const entry = openFor(codes, reader);
  if (!entry.readBy) throw codeGone();
  return entry;
};

export const purposeOf = ({ confirms }: Pick<Code, "confirms">): CodePurpose =>
  confirms ? "confirm" : "enter";

export const end = (code: Code, why: NonNullable<Code["ended"]>): void => {
  code.ended = why;
  tell(code, why);
};

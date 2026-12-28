// One live code of a computer (RF-US-02, RF-US-29; ADR-0031 §4), as computerCodes.ts keeps it: what it is for, where it
// is, who may still approve it, and telling its waiting computer. The rules of asking, reading and approving are there.
import type { CodeComputer, CodePurpose, CodeStep, CodeWait } from "../shared/types";
import { hashToken } from "./hashToken";
import { SigninError } from "./signinError";
import { stillLasts } from "./stillLasts";

// The session that asks to confirm who acts on it, and whose it is.
export interface CodeSession {
  tokenHash: string;
  userId: string;
}

export interface Code {
  secretHash: string;
  until: number;
  // How long it lasts, unread or once read.
  lastsMs: number;
  network: string;
  computer: Omit<CodeComputer, "isSameNetwork">;
  confirms: CodeSession | null;
  // A code to confirm that no longer serves: its owner refused it, or a phone with another account read it.
  ended: "refused" | "otherAccount" | null;
  // Some phone read it; from then on it lasts as long again, once.
  isRead: boolean;
  // The challenges given to approve it with a fingerprint (ADR-0031 §4): each one used once, they go with the code.
  challenges: Set<string>;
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
  return code.isRead ? "read" : "new";
};

export const live = (code: Code | undefined, now: Date): Code | undefined =>
  code && stillLasts(code.until, code.lastsMs, now) ? code : undefined;

export const codeGone = (): SigninError =>
  new SigninError(410, "code_expired", "The code no longer serves: scan the new one.");

// A code a phone read, now. Its id is all it takes to read it; to approve it, a fingerprint (approveComputerCode.ts).
export interface CodeAt {
  code: string;
  now: Date;
}

// A live code still to approve.
export const openCode = (codes: Codes, { code, now }: CodeAt): Code => {
  const entry = live(codes.get(hashToken(code)), now);
  if (!entry || entry.ended || entry.userId) throw codeGone();
  return entry;
};

export const purposeOf = ({ confirms }: Pick<Code, "confirms">): CodePurpose =>
  confirms ? "confirm" : "enter";

export const end = (code: Code, why: NonNullable<Code["ended"]>): void => {
  code.ended = why;
  tell(code, why);
};

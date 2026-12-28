// How many live codes there may be (ADR-0043 §5, RF-US-29, RF-CF-17), and forgetting the ones that expired: per network
// and in all for those who come in, without session; per account for those who confirm.
import { live, tell, type Codes, type CodeSession } from "./codeEntry";
import { SigninError } from "./signinError";
import type { SigninLimits } from "./signinSetup";

interface Room {
  codes: Codes;
  limits: SigninLimits;
}

const tooMany = (): SigninError => new SigninError(429, "too_many_codes", "Too many codes: wait a while.");

export const prune = (codes: Codes, now: Date): void => {
  for (const [key, code] of codes) {
    if (live(code, now)) continue;
    tell(code, "expired");
    codes.delete(key);
  }
};

// ADR-0043 §5: a network holds at most computerCodesPerNetwork live codes (a shop's few computers, each renewing its
// own), so nobody without session can use up the codes of everyone; past computerCodesInAll, nobody gets a new one
// until some expire: the memory stays bounded.
export const checkRoom = ({ codes, limits }: Room, network: string): void => {
  const toEnter = [...codes.values()].filter(({ confirms }) => !confirms);
  const ofNetwork = toEnter.filter((code) => code.network === network).length;
  if (toEnter.length >= limits.computerCodesInAll || ofNetwork >= limits.computerCodesPerNetwork)
    throw tooMany();
};

// RF-US-29: an account holds at most confirmCodesPerAccount live codes to confirm; one more ends its oldest. They do not
// count for the network, so nobody without session leaves an account without a way to confirm.
export const makeRoom = ({ codes, limits }: Room, { userId }: CodeSession): void => {
  const ofAccount = [...codes].filter(([, { confirms }]) => confirms?.userId === userId);
  const isOver = Math.max(0, ofAccount.length + 1 - limits.confirmCodesPerAccount);
  for (const [key, code] of ofAccount.slice(0, isOver)) {
    tell(code, "expired");
    codes.delete(key);
  }
};

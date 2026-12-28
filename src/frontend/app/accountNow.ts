// RNF-29 CU-01 (S11 NEW-4): who is in now, and the end of a session. The session the person left (leftSession) is nobody's
// in this browser, though the server has not closed it yet: whoever finds it, in any tab, waits for the one that is closing
// it and closes it if that one could not (it was shut, there was no network), and answers as without a session.
import { HttpError } from "@lib/http/HttpError";
import { deleteSession, getAccount } from "@features/login/api";
import { leftSession } from "@features/login/leftSession";
import type { SignedInAccount } from "@shared/login/types";
import { inTurn } from "./turns";

const TURN = "leaving";

const isLeft = ({ sessionRef }: SignedInAccount): boolean => leftSession.isIt(sessionRef);

const nobody = (): HttpError =>
  new HttpError({ kind: "sessionExpired", status: 401, code: null, message: "The person left." });

// Without a session, the one that was left is closed.
const askAccount = async (): Promise<SignedInAccount> => {
  try {
    return await getAccount();
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) leftSession.closed();
    throw error;
  }
};

// Only that one: the server closes none but the one named, so whoever came in meanwhile stays in. Without asking first who
// is in: the sign-out goes even if that cannot be answered (S11 NEW-17). It never fails: the next accountNow tries again.
const closeLeft = async (): Promise<void> => {
  const left = leftSession.which();
  if (left) await deleteSession(left.ref).then(leftSession.closed, () => undefined);
};

const finishLeaving = async (): Promise<SignedInAccount> => {
  // Asked again in its turn: someone may have come in meanwhile, with another session.
  const account = await askAccount();
  if (!isLeft(account)) return account;
  await closeLeft();
  throw nobody();
};

export const accountNow = async (): Promise<SignedInAccount> => {
  const account = await askAccount();
  return isLeft(account) ? inTurn(TURN, finishLeaving) : account;
};

// The session's ref; undefined: the app did not know yet who was in (S11 NEW-6).
export const endSession = async (ref: string | null | undefined): Promise<void> => {
  leftSession.leave(ref);
  await inTurn(TURN, closeLeft);
};

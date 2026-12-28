// RNF-29 CU-01 (S11 NEW-4): who is in now, and the end of a session. The session the person left (leftSession) is nobody's
// in this browser, though the server has not closed it yet: whoever finds it, in any tab, waits for the one that is closing
// it and closes it if that one could not (it was shut, there was no network), and answers as without a session. Before
// closing it, what every tab had told the person was done goes to the server, for a bounded time (S11 NEW-7); what could
// not go is kept for that account (keptPosts).
import { HttpError } from "@lib/http/HttpError";
import { deleteSession, getAccount } from "@features/login/api";
import { leftSession } from "@features/login/leftSession";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import type { SignedInAccount } from "@shared/login/types";
import { keptPosts } from "./keptPosts";
import { allSent, inTurn, within } from "./turns";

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

const finishLeaving = async (): Promise<SignedInAccount> => {
  // Asked again in its turn: someone may have come in meanwhile, with another session, which is not to be closed.
  const account = await askAccount();
  if (!isLeft(account)) return account;
  await within(keptPosts.send(accountMark(account.account.email)));
  await deleteSession().then(leftSession.closed, () => undefined);
  throw nobody();
};

export const accountNow = async (): Promise<SignedInAccount> => {
  const account = await askAccount();
  return isLeft(account) ? inTurn(TURN, finishLeaving) : account;
};

export interface Leaving {
  // undefined: the app did not know yet who was in (S11 NEW-6).
  ref: string | null | undefined;
  // Whose is what was kept.
  who: string | null;
  // This tab's own operations, on their way.
  sent: Promise<void>;
}

// It never fails: a session that could not be closed is closed by the next accountNow. Whoever leaves is told what did
// not go, also from another tab.
export const endSession = async ({ ref, who, sent }: Leaving): Promise<void> => {
  leftSession.leave(ref);
  await inTurn(TURN, async () => {
    await within(sent);
    await allSent();
    await finishLeaving();
  }).catch(() => undefined);
  if (who !== null) keptPosts.say(who);
};

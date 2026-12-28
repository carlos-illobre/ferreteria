// RNF-29 CU-01 (S11 NEW-4): who is in now, and the end of a session. The session the person left (leftSession) is nobody's
// in this browser, though the server has not closed it yet: whoever finds it, in any tab, waits for the one that is closing
// it and closes it if that one could not (it was shut, there was no network), and answers as without a session. One tab
// at a time: what still waited for its «Deshacer» goes before the session does.
import { HttpError } from "@lib/http/HttpError";
import { deleteSession, getAccount } from "@features/login/api";
import { leftSession } from "@features/login/leftSession";
import type { SignedInAccount } from "@shared/login/types";

const TURN = `${import.meta.env.BASE_URL}|leaving`;

// A browser without locks does not wait for the other tabs.
const inTurn = async <T>(run: () => Promise<T>): Promise<T> =>
  navigator.locks ? await navigator.locks.request(TURN, run) : run();

const isLeft = ({ sessionRef }: SignedInAccount): boolean => leftSession.isIt(sessionRef);

const nobody = (): HttpError =>
  new HttpError({ kind: "sessionExpired", status: 401, code: null, message: "The person left." });

const finishLeaving = async (): Promise<SignedInAccount> => {
  // Asked again in its turn: someone may have come in meanwhile, with another session.
  const account = await getAccount();
  if (!isLeft(account)) return account;
  await deleteSession().catch(() => undefined);
  throw nobody();
};

export const accountNow = async (): Promise<SignedInAccount> => {
  const account = await getAccount();
  return isLeft(account) ? inTurn(finishLeaving) : account;
};

// It never fails: a session that could not be closed is closed by the next accountNow.
export const endSession = async (ref: string | null, before: () => Promise<void>): Promise<void> => {
  leftSession.leave(ref);
  await inTurn(async () => {
    await before();
    await deleteSession();
  }).catch(() => undefined);
};

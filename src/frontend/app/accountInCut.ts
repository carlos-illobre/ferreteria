// RF-SC-04, RF-SC-10 (ADR-0060 §2): who is in when the server does not answer: whoever this sign-in's copy opens for, with the
// last permissions the device knew. Not someone who left, whose session the server has not closed yet (S11 NEW-4); and any
// answer of the server, also a refusal, says more than the copy.
import { HttpError } from "@lib/http/HttpError";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { leftSession } from "@features/login/leftSession";
import type { SignedInAccount } from "@shared/login/types";

// Who is in, asked; null: nobody.
export type Asked = Promise<SignedInAccount | null>;

const isSilent = (error: unknown): boolean =>
  error instanceof HttpError && (error.status === 0 || (error.status >= 502 && error.status <= 504));

export const accountInCut = async (error: unknown): Asked => {
  if (!isSilent(error)) return null;
  const copy = await offlineDevice.read();
  return copy && !leftSession.isIt(copy.account.sessionRef) ? copy.account : null;
};

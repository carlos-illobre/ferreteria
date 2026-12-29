// What names a sign-in (ADR-0060 §3): its session's ref. A session older than the refs has none: it signs in again.
import { ApiError } from "@modules/request-guard/server/apiError";
import type { SignedInSession } from "@modules/signin/server/signinSetup";

export const signInOf = ({ ref }: SignedInSession): string => {
  if (ref === null)
    throw new ApiError(409, "signin_too_old", "This session cannot keep anything: sign in again.");
  return ref;
};

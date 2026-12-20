// RF-US-29 (ADR-0047 §8): the browser goes to Google again to confirm who acts. When it cannot even leave (no
// connection, refused, too many attempts) it says why with the sign-in's own notice and answers false, so the
// button is free again; true once it is on its way.
import { HttpError } from "@lib/http/HttpError";
import { getGoogleConfirm } from "@features/login/api";
import { signInNotice, type SignInProblem } from "@features/login/signInNotice";

const problemOf = (error: unknown): SignInProblem => {
  if (!(error instanceof HttpError)) return "failed";
  if (error.status === 429) return "limited";
  return error.kind === "offline" ? "offline" : "failed";
};

export const confirmWithGoogle = async (): Promise<boolean> => {
  try {
    await getGoogleConfirm(location.pathname);
    return true;
  } catch (error) {
    signInNotice(problemOf(error));
    return false;
  }
};

// RF-US-02, RF-US-29 on the phone: why the computer did not go in (or its change was not confirmed), by the server's
// answer: offline, a code that no longer serves or is no computer's code, one of a computer with another account, a
// fingerprint of an account no longer authorized, too many attempts; anything else. What the phone can do on the way (Google, registering the
// fingerprint, putting it again) is no failure: useComputerScan goes on.
import type { CodePurpose } from "@modules/signin/shared/types";
import { HttpError } from "@lib/http/HttpError";
import { signInNotice, type SignInProblem } from "./signInNotice";

const byCode: Record<string, SignInProblem> = {
  code_of_other_account: "otherAccount",
  account_not_authorized: "denied",
  phone_of_other_account: "phoneInUse",
};

const byStatus: Record<number, SignInProblem> = {
  0: "offline",
  400: "code",
  410: "code",
  429: "limited",
};

const known = (error: unknown): SignInProblem | undefined =>
  error instanceof HttpError ? (byCode[error.code ?? ""] ?? byStatus[error.status]) : undefined;

// What any other failure is called, by what the code was for.
const otherwise: Record<CodePurpose, SignInProblem> = {
  enter: "computer",
  confirm: "confirmComputer",
  connect: "connect",
};

export const scanNotice = (error: unknown, purpose: CodePurpose): void => {
  signInNotice(known(error) ?? otherwise[purpose]);
};

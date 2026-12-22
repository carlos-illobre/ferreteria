// Where Ferrebress plugs in the request-guard module (ADR-0054 §2 and §4): the one place that turns a failure into an
// answer (ADR-0028 §7, ADR-0046 §3). The module answers its ApiError and the 500; refusalOf answers the refusals of
// the access module, naming the missing permission (ADR-0047 §3), and of the sign-in module (ADR-0053 §1).
import { AccessError } from "@modules/access/server/accessError";
import { createAnswerError, type Refusal } from "@modules/request-guard/server/answerError";
import { SigninError } from "@modules/signin/server/signinError";
import type { AppEnv } from "./appEnv";

const refusalOf = (error: Error): Refusal | undefined => {
  if (error instanceof AccessError) return { status: error.status, body: error.refusal };
  if (error instanceof SigninError)
    return { status: error.status, body: { code: error.code, message: error.message } };
  return undefined;
};

export const answerError = createAnswerError<AppEnv>({ refusalOf });

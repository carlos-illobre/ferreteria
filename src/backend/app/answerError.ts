// The one place that turns a failure into an answer (ADR-0028 §7, ADR-0046 §3): { code, message } with its
// status; a refusal of the access module also names the missing permission (ADR-0047 §3); one of the sign-in module
// answers the same way (ADR-0053 §1). Anything else is a server failure (disk full, database locked): it is logged
// and answers 500 without details.
import type { Context } from "hono";
import { AccessError } from "@modules/access/server/accessError";
import { SigninError } from "@modules/signin/server/signinError";
import { ApiError } from "./apiError";

export const answerError = (error: Error, c: Context): Response => {
  if (error instanceof AccessError) return c.json(error.refusal, error.status);
  if (error instanceof ApiError || error instanceof SigninError)
    return c.json({ code: error.code, message: error.message }, error.status);
  console.error(error);
  return c.json({ code: "server_failure", message: "The server could not answer." }, 500);
};

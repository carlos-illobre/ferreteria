// S11 NEW-13 (RF-GE-05, RNF-29): an action goes in the name of the session's account, so one done by another person on that
// same browser (a retry, or one that goes out late) is refused before anything reads or remembers it. A page says whose
// it is (accountHeader); a request that says nothing goes on, as before.
import { createMiddleware } from "hono/factory";
import { ApiError } from "@modules/request-guard/server/apiError";
import { accountHeader } from "@modules/request-guard/shared/protocol";
import { accountMark } from "@shared/login/accountMark";
import type { AppEnv } from "./appEnv";

export const sameAccount = createMiddleware<AppEnv>(async (c, next) => {
  const who = c.req.header(accountHeader);
  if (who !== undefined && who !== accountMark(c.var.session.email))
    throw new ApiError(409, "account_changed", "The action is another account's.");
  await next();
});

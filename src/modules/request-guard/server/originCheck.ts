// CSRF (ADR-0043 §4): a request that changes something must carry an Origin of this same site, JSON bodies too
// (hono/csrf only looks at forms). With a SameSite=Lax session cookie this is all the protection needed. The
// request URL is built from the Host the browser asked for, so a proxy in front must keep it.
import { createMiddleware } from "hono/factory";
import { guardCodes } from "../shared/protocol";
import { ApiError } from "./apiError";
import { isRead } from "./isRead";

const hostOf = (url: string | undefined): string | undefined => (url ? URL.parse(url)?.host : undefined);

export const originCheck = createMiddleware(async (c, next) => {
  if (!isRead(c.req.method) && hostOf(c.req.header("Origin")) !== hostOf(c.req.url)) {
    throw new ApiError(403, guardCodes.foreignOrigin, "The request does not come from this site.");
  }
  await next();
});

// CSRF (ADR-0043 §4): a request that changes something must come from a page of this same site. With the
// SameSite=Lax cookie this is all the protection needed; Caddy (and Vite's proxy) keep the Host the browser asked
// for, and the request URL is built from it.
import { createMiddleware } from "hono/factory";
import { ApiError } from "@modules/request-guard/server/apiError";
import { isRead } from "./isRead";

const hostOf = (url: string | undefined): string | undefined => (url ? URL.parse(url)?.host : undefined);

export const originCheck = createMiddleware(async (c, next) => {
  if (!isRead(c.req.method) && hostOf(c.req.header("Origin")) !== hostOf(c.req.url)) {
    throw new ApiError(403, "foreign_origin", "The request does not come from this site.");
  }
  await next();
});

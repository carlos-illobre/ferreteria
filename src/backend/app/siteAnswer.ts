// ADR-0068 §1: what every answer carries, whatever web server is in front: pages, files, the API, refusals and failures. The
// security headers of siteHeaders, but where the answer brings a stricter one of its own (the receipt's page, ADR-0063 §5), and
// Strict-Transport-Security when the site's address is https. A stream says that nobody in between may hold it back: nginx
// obeys X-Accel-Buffering, and no-transform keeps a proxy from compressing it (ADR-0030 §1).
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { siteOrigin } from "@modules/signin/server/siteOrigin";
import { siteHeaders } from "@shared/security/siteHeaders";

const transportSecurity = "max-age=31536000; includeSubDomains";
const common = Object.entries(siteHeaders);
const atOnce = [
  ["X-Accel-Buffering", "no"],
  ["Cache-Control", "private, no-store, no-transform"],
] as const;
const isStream = ({ headers }: Response): boolean =>
  headers.get("Content-Type")?.startsWith("text/event-stream") === true;

const isHttps = (c: Context): boolean => siteOrigin(c).origin.startsWith("https:");

export const siteAnswer = createMiddleware(async (c, next) => {
  await next();
  const missing = common.filter(([name]) => !c.res.headers.has(name));
  for (const [name, value] of missing) c.header(name, value);
  if (isHttps(c)) c.header("Strict-Transport-Security", transportSecurity);
  if (isStream(c.res)) for (const [name, value] of atOnce) c.header(name, value);
});

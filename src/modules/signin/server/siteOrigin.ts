// The site's own origin and the passkeys' RP ID (ADR-0031 §1 and §3): the web server in front keeps the Host
// the browser asked for, and the app lets in only its own addresses (ADR-0068 §5); the app itself
// speaks plain HTTP, so the scheme is HTTPS but on
// localhost (`pnpm dev:full`, the end-to-end tests), the one host browsers trust without it.
import type { Context } from "hono";

export const siteOrigin = (c: Context): { origin: string; rpID: string } => {
  const { host, hostname } = new URL(c.req.url);
  const scheme = hostname === "localhost" ? "http" : "https";
  return { origin: `${scheme}://${host}`, rpID: hostname };
};

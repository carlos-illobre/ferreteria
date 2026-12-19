// The client's address, for the limits per address of Ingreso (ADR-0031 §8, ADR-0043 §5): the one Caddy, the edge,
// writes last in X-Forwarded-For; it ignores what the client sent. Without the header (development, tests), "local".
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";

export const clientIp = (c: Context<AppEnv>): string => {
  const forwarded = c.req.header("X-Forwarded-For") ?? "";
  return forwarded.slice(forwarded.lastIndexOf(",") + 1).trim() || "local";
};

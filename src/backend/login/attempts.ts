// The limit of failed sign-in attempts per IP (ADR-0031 §8, ADR-0043 §5): after 10 in 15 minutes the sign-in
// routes refuse that address until the window ends. Only failures count: the shop's three users share one IP.
// Kept in the instance's memory, so a deploy resets it (ADR-0043, accepted). The IP is the one Caddy, the edge,
// writes last in X-Forwarded-For; it ignores what the client sent.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";

const maxFailures = 10;
const windowMs = 15 * 60 * 1000;
// Past this many addresses, the ones whose window ended are forgotten.
const pruneAt = 1000;

const failures = new Map<string, { count: number; since: number }>();

const ipOf = (c: Context<AppEnv>): string => {
  const forwarded = c.req.header("X-Forwarded-For") ?? "";
  return forwarded.slice(forwarded.lastIndexOf(",") + 1).trim() || "local";
};

type Failures = { count: number; since: number };

const liveEntry = (ip: string, now: number): Failures | undefined => {
  const entry = failures.get(ip);
  return entry && now - entry.since < windowMs ? entry : undefined;
};

const prune = (now: number): void => {
  for (const [ip, entry] of failures) if (now - entry.since >= windowMs) failures.delete(ip);
};

export const attempts = {
  isBlocked: (c: Context<AppEnv>): boolean =>
    (liveEntry(ipOf(c), c.var.clock().getTime())?.count ?? 0) >= maxFailures,
  fail: (c: Context<AppEnv>): void => {
    const ip = ipOf(c);
    const now = c.var.clock().getTime();
    if (failures.size >= pruneAt) prune(now);
    const entry = liveEntry(ip, now);
    failures.set(ip, entry ? { count: entry.count + 1, since: entry.since } : { count: 1, since: now });
  },
};

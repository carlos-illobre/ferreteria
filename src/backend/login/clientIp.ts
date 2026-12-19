// The client's address, for the limits per address of Ingreso (ADR-0031 §8, ADR-0043 §3, §5). On the proxy's socket,
// which only the shared Caddy can open, the one Caddy, the edge, writes last in X-Forwarded-For (it ignores what the
// client sent). Over TCP anyone on the machine can connect and write that header, so there it is the peer's own
// address. Without either (no header, an in-process request), "local".
import type { Context } from "hono";
import type { AppEnv, Peer } from "@backend/app/appEnv";

const forwardedClient = (c: Context<AppEnv>): string => {
  const forwarded = c.req.header("X-Forwarded-For") ?? "";
  return forwarded.slice(forwarded.lastIndexOf(",") + 1).trim() || "local";
};

// An in-process request (tests) has no peer: like TCP without an address.
const unknownPeer: Peer = { via: "tcp", address: undefined };

export const clientIp = (c: Context<AppEnv>): string => {
  const peer = (c.env as AppEnv["Bindings"] | undefined)?.peer ?? unknownPeer;
  return peer.via === "socket" ? forwardedClient(c) : (peer.address ?? "local");
};

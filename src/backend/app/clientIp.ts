// The client's address, for the limits per address of Ingreso (ADR-0031 §8, ADR-0043 §3, §5; ADR-0068 §4). X-Forwarded-For counts
// only when a proxy we trust writes it: on the Unix socket, which only the web server of the machine can open, or over TCP from an address
// of TRUSTED_PROXIES. Each proxy adds at the end whoever asked it, so from the end the first one that is not a trusted proxy
// is the client: what the client wrote itself is before that. From anybody else over TCP, the header is not believed: it is the peer's own
// address. Without either (no header, an in-process request), "local". A proxy may add the port, which is not who asks; what is no
// address is «unknown», the same for everybody, so nobody gets out of a limit by writing something new.
import { isIP } from "node:net";
import type { Context } from "hono";
import type { AppEnv, Peer } from "./appEnv";
import type { IsTrustedProxy } from "./trustedProxies";

// An in-process request (tests) has no peer: like TCP without an address.
const unknownPeer: Peer = { via: "tcp", address: undefined };

interface Asked {
  isTrustedProxy: IsTrustedProxy;
  // Nobody named, or only proxies.
  otherwise: string;
}

// «192.0.2.7:51234», «[2001:db8::7]:51234» and «[2001:db8::7]», as some load balancers write them.
const withPort = /^(?:([\d.]+):\d+|\[([\da-f:.]+)\](?::\d+)?)$/i;
const withoutPort = (hop: string): string => {
  const [, v4, v6] = withPort.exec(hop) ?? [];
  return v4 ?? v6 ?? hop;
};
const addressIn = (hop: string): string => {
  const address = withoutPort(hop);
  return isIP(address) === 0 || address.includes("%") ? "unknown" : address;
};

const named = (c: Context<AppEnv>, { isTrustedProxy, otherwise }: Asked): string =>
  (c.req.header("X-Forwarded-For") ?? "")
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean)
    .map(addressIn)
    .findLast((address) => !isTrustedProxy(address)) ?? otherwise;

export const clientIp = (c: Context<AppEnv>): string => {
  const env = c.env as AppEnv["Bindings"] | undefined;
  const { peer, isTrustedProxy } = { peer: unknownPeer, isTrustedProxy: () => false, ...env };
  if (peer.via === "socket") return named(c, { isTrustedProxy, otherwise: "local" });
  const own = peer.address ?? "local";
  return isTrustedProxy(own) ? named(c, { isTrustedProxy, otherwise: own }) : own;
};

// The client's address for the limits of Ingreso (ADR-0043 §3, §5): X-Forwarded-For counts only on the
// socket, which only the machine's web server can open, and from a proxy of TRUSTED_PROXIES (ADR-0068 §4); from anybody else over TCP, who can
// write that header, the peer.
import { request } from "node:http";
import { join } from "node:path";
import { Hono, type Context } from "hono";
import { expect, it } from "vitest";
import type { AppEnv, Peer } from "./appEnv";
import { startServer } from "./startServer";
import { clientIp } from "./clientIp";
import { tempFolder } from "./tempFolder";
import { trustedProxies } from "./trustedProxies";

const from = (peer: Peer | undefined, forwarded?: string, trusted?: string): Context<AppEnv> =>
  ({
    env: peer && { peer, ...(trusted && { isTrustedProxy: trustedProxies(trusted) }) },
    req: { header: () => forwarded },
  }) as unknown as Context<AppEnv>;
const proxy: Peer = { via: "tcp", address: "::ffff:10.0.0.2" };

it.each([
  [
    "the socket: the address the web server wrote last",
    from({ via: "socket" }, "203.0.113.9, 192.0.2.7"),
    "192.0.2.7",
  ],
  ["the socket without the header", from({ via: "socket" }), "local"],
  [
    "TCP: the peer, whatever the header says",
    from({ via: "tcp", address: "127.0.0.1" }, "192.0.2.7"),
    "127.0.0.1",
  ],
  ["TCP without a peer address", from({ via: "tcp", address: undefined }, "192.0.2.7"), "local"],
  ["an in-process request", from(undefined, "192.0.2.7"), "local"],
  [
    "TCP from a trusted proxy: what it wrote last, not what the client put before",
    from(proxy, "203.0.113.9, 192.0.2.7", "10.0.0.0/8"),
    "192.0.2.7",
  ],
  [
    "two trusted proxies, one after the other: the client is before both",
    from(proxy, "203.0.113.9, 192.0.2.7, 10.0.0.3", "10.0.0.0/8"),
    "192.0.2.7",
  ],
  [
    "the socket behind a load balancer that is trusted",
    from({ via: "socket" }, "192.0.2.7, 10.0.0.3", "10.0.0.3"),
    "192.0.2.7",
  ],
  ["a proxy that writes the port too", from({ via: "socket" }, "192.0.2.7:51234"), "192.0.2.7"],
  ["an IPv6 one with its port", from({ via: "socket" }, "[2001:db8::7]:51234"), "2001:db8::7"],
  ["an IPv6 one in brackets", from({ via: "socket" }, "[2001:db8::7]"), "2001:db8::7"],
  ["an IPv6 one as it is", from({ via: "socket" }, "2001:db8::7"), "2001:db8::7"],
  ["what is not an address", from({ via: "socket" }, "203.0.113.9, made-up-1"), "unknown"],
  ["nor is one with something glued", from({ via: "socket" }, "192.0.2.7:1:2"), "unknown"],
  ["nor one that names a network card", from({ via: "socket" }, "fe80::1%made-up"), "unknown"],
  [
    "a trusted proxy with its port",
    from({ via: "socket" }, "192.0.2.7:51234, 10.0.0.3:443", "10.0.0.3"),
    "192.0.2.7",
  ],
  ["a trusted proxy that says nothing", from(proxy, undefined, "10.0.0.2"), "::ffff:10.0.0.2"],
  ["TCP from a proxy that is not declared", from(proxy, "192.0.2.7", "10.0.0.9"), "::ffff:10.0.0.2"],
])("ADR-0043 §3, ADR-0068 §4: %s", (_, c, ip) => {
  expect(clientIp(c)).toBe(ip);
});

// The real server with one public route that answers the address it sees.
const serve = (socket?: string, trusted = "") => {
  const dir = tempFolder();
  const probe = new Hono<AppEnv>().get("/", (c) => c.text(clientIp(c)));
  const config = {
    host: "127.0.0.1",
    port: 0,
    socket,
    dbFile: join(dir, "f.db"),
    staticDir: dir,
    version: "t",
    isTrustedProxy: trustedProxies(trusted),
  };
  return startServer(
    config,
    { routes: {}, publicRoutes: { "../probe/x.ts": { publicRoutes: probe } }, onStart: {} },
    () => new Date(),
  );
};

const seen = (target: { port?: number | undefined; socketPath?: string }): Promise<string> =>
  new Promise((answered) => {
    const headers = { "X-Forwarded-For": "192.0.2.7" };
    request({ ...target, path: "/api/probe", headers }, (response) => {
      response.setEncoding("utf8");
      response.on("data", answered);
    }).end();
  });

it("ADR-0043 §3: a local process that writes X-Forwarded-For over TCP is still its own address", async () => {
  const server = await serve();
  expect(await seen({ port: server.port })).toBe("127.0.0.1");
  await server.close();
});

it("ADR-0068 §4: over TCP from a declared proxy, the address it writes", async () => {
  const server = await serve(undefined, "127.0.0.1");
  expect(await seen({ port: server.port })).toBe("192.0.2.7");
  await server.close();
});

it("ADR-0043 §3: on the socket, the address the web server writes", async () => {
  const socketPath = join(tempFolder(), "http.sock");
  const server = await serve(socketPath);
  expect(await seen({ socketPath })).toBe("192.0.2.7");
  await server.close();
});

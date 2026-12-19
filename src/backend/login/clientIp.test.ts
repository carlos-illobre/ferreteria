// The client's address for the limits of Ingreso (ADR-0043 §3, §5): X-Forwarded-For counts only on the proxy's
// socket, which only the shared Caddy can open; over TCP, where any local process can write that header, the peer.
import { mkdtempSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono, type Context } from "hono";
import { expect, it } from "vitest";
import type { AppEnv, Peer } from "@backend/app/appEnv";
import { startServer } from "@backend/app/startServer";
import { clientIp } from "./clientIp";

const from = (peer: Peer | undefined, forwarded?: string): Context<AppEnv> =>
  ({ env: peer && { peer }, req: { header: () => forwarded } }) as unknown as Context<AppEnv>;

it.each([
  [
    "the socket: the address Caddy wrote last",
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
])("ADR-0043 §3: %s", (_, c, ip) => {
  expect(clientIp(c)).toBe(ip);
});

// The real server with one public route that answers the address it sees.
const serve = (socket?: string) => {
  const dir = mkdtempSync(join(tmpdir(), "ferrebress-ip-"));
  const probe = new Hono<AppEnv>().get("/", (c) => c.text(clientIp(c)));
  const config = {
    host: "127.0.0.1",
    port: 0,
    socket,
    dbFile: join(dir, "f.db"),
    staticDir: dir,
    version: "t",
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

it("ADR-0043 §3: on the socket, the address Caddy writes", async () => {
  const socketPath = join(mkdtempSync(join(tmpdir(), "ferrebress-ip-")), "http.sock");
  const server = await serve(socketPath);
  expect(await seen({ socketPath })).toBe("192.0.2.7");
  await server.close();
});

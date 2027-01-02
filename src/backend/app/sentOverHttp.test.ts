// ADR-0068 §2, ADR-0043 §5: the server's own limits with nobody in front, over a real connection: a body over its limit is refused
// whatever it says of its size (chunked, a false Content-Length), and the headers and the compression arrive as sent.
import { connect, type Socket } from "node:net";
import { request } from "node:http";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { databaseBytes } from "@backend/db/dialect";
import { apiVersion } from "@shared/api-version";
import { securityLimits } from "@shared/security/securityLimits";
import { siteHeaders } from "@shared/security/siteHeaders";
import { writeFileSync } from "node:fs";
import { featureModules } from "./featureModules";
import { startServer, type RunningServer } from "./startServer";
import { tempFolder } from "./tempFolder";
import { testApp, testSessionCookie } from "./testApp";

let server: RunningServer;
beforeAll(async () => {
  const dir = tempFolder();
  const dbFile = join(dir, "f.db");
  // With its signed-in user.
  writeFileSync(dbFile, await databaseBytes((await testApp()).db));
  const config = { host: "127.0.0.1", port: 0, socket: undefined, dbFile, staticDir: dir, version: "t" };
  server = await startServer(config, featureModules, () => new Date("2026-12-16T15:00:00.000Z"));
}, 20_000);
afterAll(() => server.close());

const own = (type: string): Record<string, string> => ({
  Host: "localhost",
  Origin: "http://localhost",
  Cookie: testSessionCookie,
  "Content-Type": type,
  "X-Api-Version": String(apiVersion),
  "Idempotency-Key": crypto.randomUUID(),
});

interface Sending {
  path: string;
  headers: Record<string, string>;
  bytes: number;
}
// In pieces and without saying how much: chunked. A server that stops listening after answering is no failure.
const chunked = ({ path, headers, bytes }: Sending): Promise<number> =>
  new Promise((answered, failed) => {
    const asking = request({ port: server.port, path, method: "POST", headers }, (response) => {
      response.resume();
      answered(Number(response.statusCode));
    });
    asking.on("error", failed);
    for (let sent = 0; sent < bytes; sent += 65_536)
      asking.write(Buffer.alloc(Math.min(65_536, bytes - sent)));
    asking.end();
  });

// What the server says to those raw lines.
const raw = (lines: readonly string[], body = ""): Promise<string> =>
  new Promise((answered) => {
    let said = "";
    const socket: Socket = connect(Number(server.port), "127.0.0.1", () =>
      socket.write(`${lines.join("\r\n")}\r\n\r\n${body}`),
    );
    socket.setEncoding("utf8");
    socket.on("data", (text: string) => {
      said += text;
      socket.end();
    });
    socket.on("close", () => answered(said));
  });
const lines = (path: string, headers: Record<string, string>): string[] => [
  `POST ${path} HTTP/1.1`,
  ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
];

describe("a body over its limit, without saying its size", () => {
  const { requestBytes, photoBytes, diagramBytes, sheetBytes } = securityLimits;
  it.each([
    ["an action", "/api/settings/preferences", "application/json", requestBytes],
    ["a photo", "/api/catalog/photo", "image/webp", photoBytes],
    [
      "a diagram",
      "/api/processes/save?id=00000000-0000-7000-8000-000000000001&version=1",
      "application/vnd.bpmn+xml",
      diagramBytes,
    ],
    ["a sheet", "/api/lists/sheet", "text/csv", sheetBytes],
    ["a type glued to a photo's", "/api/catalog/photo", "image/webpfoo", requestBytes],
  ])("ADR-0043 §5: %s answers 413", async (_, ...[path, type, limit]) => {
    expect(await chunked({ path, headers: own(type), bytes: limit + 1 })).toBe(413);
  });

  it("ADR-0043 §5: a file where none goes is refused without reading it", async () => {
    const sent = { path: "/api/settings/preferences", headers: own("image/webp"), bytes: requestBytes + 1 };
    expect(await chunked(sent)).toBe(400);
  });

  it("ADR-0043 §5: without a session, a file has only the common limit", async () => {
    const headers = { ...own("image/webp"), Cookie: "" };
    expect(await chunked({ path: "/api/catalog/photo", headers, bytes: requestBytes + 1 })).toBe(413);
  });
});

describe("a false size", () => {
  it("ADR-0068 §2: more than the limit is refused before it arrives", async () => {
    const headers = { ...own("application/json"), "Content-Length": "999999999" };
    expect(await raw(lines("/api/settings/preferences", headers))).toMatch(/^HTTP\/1\.1 413 /);
  });

  it("ADR-0068 §2: less than what comes: what is left over never gets to be another request", async () => {
    const headers = { ...own("application/json"), "Content-Length": "2" };
    const said = await raw(lines("/api/login/nothing", headers), `{}${"x".repeat(5000)}`);
    expect(said.match(/^HTTP\/1\.1 \d+/gm)).toEqual([expect.stringMatching(/ 40[04]$/)]);
  });

  it("ADR-0068 §2: a size and chunks at once (a request hidden in another) is refused", async () => {
    const headers = { ...own("application/json"), "Content-Length": "4", "Transfer-Encoding": "chunked" };
    expect(await raw(lines("/api/login/nothing", headers), "0\r\n\r\n")).toMatch(/^HTTP\/1\.1 400 /);
  });
});

it("ADR-0068 §1 and §3: the headers and the compression, as they arrive", async () => {
  const address = `http://localhost:${String(server.port)}`;
  const headers = { Cookie: testSessionCookie, "Accept-Encoding": "gzip" };
  const response = await fetch(`${address}/api/roles/roles`, { headers });
  const arrived = ["X-Content-Type-Options", "Content-Encoding"].map((name) => response.headers.get(name));
  expect([response.status, ...arrived]).toEqual([200, "nosniff", "gzip"]);
  expect(await response.json()).toBeTypeOf("object");
});

it.each<[string, string[], number]>([
  ["lines that are not HTTP", ["nothing"], 400],
  ["headers too long", ["GET / HTTP/1.1", "Host: localhost", `X-Long: ${"x".repeat(20_000)}`], 431],
  ["no Host", ["GET / HTTP/1.1"], 400],
  ["a Host that is none", ["GET / HTTP/1.1", "Host: a b"], 400],
])(
  "ADR-0068 §1: refused before it is a request, %s: with the security headers, once",
  async (_, ...[asked, status]) => {
    const said = await raw(asked);
    expect(said).toMatch(new RegExp(`^HTTP/1.1 ${String(status)} `));
    for (const [name, value] of Object.entries(siteHeaders))
      expect(said.toLowerCase().split(`${name}: ${value}`.toLowerCase())).toHaveLength(2);
  },
);

it("ADR-0068 §1: an answer on its way out is cut, never written over with a refusal", async () => {
  const headers = { Host: "localhost", Cookie: testSessionCookie, "X-Api-Version": String(apiVersion) };
  const asked = ["GET /api/events HTTP/1.1", ...Object.entries(headers).map((pair) => pair.join(": "))];
  const said = await new Promise<string>((answered) => {
    let text = "";
    const socket = connect(Number(server.port), "127.0.0.1", () =>
      socket.write(`${asked.join("\r\n")}\r\n\r\n`),
    );
    socket.setEncoding("utf8");
    socket.on("data", (part: string) => {
      if (!text) socket.write("nothing\r\n\r\n");
      text += part;
    });
    socket.on("close", () => answered(text));
  });
  expect(said.match(/^HTTP\/1\.1 \d+/gm)).toEqual(["HTTP/1.1 200"]);
});

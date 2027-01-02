// ADR-0068 §1: what every answer of the site carries without any web server in front: the security headers, once each and
// less strict than the answer's own, HTTPS for good only where the site is https, and a stream nobody holds back.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { liveType } from "@modules/request-guard/shared/liveEvents";
import { privatePageHeaders } from "@shared/payslips/privatePageHeaders";
import { siteHeaders } from "@shared/security/siteHeaders";
import type { AppEnv } from "./appEnv";
import { openChannel } from "./eventsFixtures";
import { postJson } from "./postJson";
import { tempFolder } from "./tempFolder";
import { testApp, type TestApp } from "./testApp";

const built = (): string => {
  const dir = tempFolder();
  mkdirSync(join(dir, "assets"));
  for (const name of ["index.html", "recibo.html", "assets/main-abc123.js"])
    writeFileSync(join(dir, name), name);
  return dir;
};
const probe = new Hono<AppEnv>()
  .get("/same", (c) => c.body(null, 304))
  .get("/raw", () => new Response("as it came"))
  .post("/broken", () => {
    throw new Error("disk full");
  })
  .post("/told", (c) => {
    c.env.tell?.("half");
    return c.json({ done: true });
  });
const site = (): Promise<TestApp> =>
  testApp({ staticDir: built(), routes: { "../probe/routes.ts": { routes: probe } } });

const headersOf = (response: Response): Record<string, string> => Object.fromEntries(response.headers);
const expected = Object.fromEntries(
  Object.entries(siteHeaders).map(([name, value]) => [name.toLowerCase(), value]),
);

describe("the security headers", () => {
  it.each<[string, number, string, RequestInit]>([
    ["a screen", 200, "/sell", {}],
    ["a file", 200, "/assets/main-abc123.js", {}],
    ["the health check", 200, "/api/health", {}],
    ["an answer of the API", 200, "/api/settings/preferences", {}],
    ["one made without Hono's context", 200, "/api/probe/raw", {}],
    ["one with nothing new", 304, "/api/probe/same", {}],
    ["no session", 401, "/api/probe/raw", { headers: { Cookie: "" } }],
    [
      "another site",
      403,
      "/api/probe/told",
      { method: "POST", headers: { Origin: "https://other.example" } },
    ],
    ["nothing there", 404, "/api/nothing", {}],
    ["no page takes it", 404, "/sell", { method: "POST" }],
    ["too large", 413, "/api/probe/told", { method: "POST", body: "x".repeat(200_000) }],
    ["a failure", 500, "/api/probe/broken", { method: "POST" }],
    ["an action told live", 200, "/api/probe/told", postJson({}, { Accept: liveType })],
  ])("ADR-0068 §1: %s (%i) carries every one", async (_, status, ...[path, init]) => {
    const { request } = await site();
    const response = await request(path, init);
    expect(response.status).toBe(status);
    expect(headersOf(response)).toMatchObject(expected);
  });

  it.each(["/recibo", "/api/payslips/page/challenge"])(
    "ADR-0063 §5: %s keeps its stricter ones, and the rest are the site's",
    async (path) => {
      const { request } = await site();
      const response = await request(path, path === "/recibo" ? {} : postJson({}, { Cookie: "" }));
      for (const [name, value] of Object.entries(privatePageHeaders))
        if (name !== "Cache-Control") expect(response.headers.get(name)).toBe(value);
      expect(response.headers.get("Cache-Control")).toContain("private, no-store");
      expect(response.headers.get("Permissions-Policy")).toBe(siteHeaders["Permissions-Policy"]);
    },
  );

  it("ADR-0068 §1: HTTPS for good only when the site's address is https", async () => {
    const { app } = await site();
    const transport = async (url: string): Promise<string | null> =>
      (await app.request(url)).headers.get("Strict-Transport-Security");
    expect(await transport("http://tienda.example/")).toBe("max-age=31536000; includeSubDomains");
    expect(await transport("http://localhost:3001/")).toBeNull();
  });
});

describe("a stream", () => {
  it("ADR-0030 §1: the event channel and an action told live are not held back, compressed nor kept", async () => {
    const test = await site();
    const channel = await test.request("/api/events", { headers: { "Accept-Encoding": "gzip" } });
    const told = await test.request(
      "/api/probe/told",
      postJson({}, { Accept: liveType, "Accept-Encoding": "gzip" }),
    );
    for (const response of [channel, told])
      expect(headersOf(response)).toMatchObject({
        "content-type": expect.stringMatching(/^text\/event-stream/),
        "x-accel-buffering": "no",
        "cache-control": "private, no-store, no-transform",
      });
    expect([channel, told].map(({ headers }) => headers.get("Content-Encoding"))).toEqual([null, null]);
    expect(await told.text()).toContain('"body":"{\\"done\\":true}"');
    await (await openChannel({ request: async () => channel })).close();
  });
});

describe("deploy/site.caddy", () => {
  it("ADR-0068 §2: the same headers, each only where the app sends none, and no limit nor compression of its own", () => {
    const file = readFileSync(new URL("../../../deploy/site.caddy", import.meta.url), "utf8");
    const said = [...file.matchAll(/^\theader ([?>+-]?)([A-Z][\w-]+)(?: "(.*)")?$/gm)].map(
      ([, mark, name, value]) => [mark, name, value],
    );
    expect(said).toEqual([
      ["?", "Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
      ...Object.entries(siteHeaders).map(([name, value]) => ["?", name, value]),
      ["-", "Server", undefined],
    ]);
    expect(file).not.toMatch(/^\t+(request_body|encode|header \{)/m);
  });
});

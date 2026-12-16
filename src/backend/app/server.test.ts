// The server's common answers (ADR-0028, ADR-0041): health, one error format, API version and ETag.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { apiVersion } from "@shared/api-version";
import type { AppEnv } from "./appEnv";
import { testApp } from "./testApp";

const probe = new Hono<AppEnv>()
  .get("/screen", (c) => c.json({ user: c.var.session.email }))
  .post("/broken", () => {
    throw new Error("disk full");
  });
const withProbe = { routes: { "../probe/routes.ts": { routes: probe } } };

describe("server", () => {
  it("ADR-0041 §6: /api/health answers without session and informs the deployed version", async () => {
    const { app } = await testApp();
    const response = await app.request("/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ version: "test" });
  });

  it("ADR-0028 §2: a feature's routes.ts is mounted at /api/<feature> with the session of who asks", async () => {
    const { request } = await testApp(withProbe);
    expect(await (await request("/api/probe/screen")).json()).toEqual({ user: "user@example.com" });
  });

  it("ADR-0031 §1: a feature's publicRoutes.ts answers without session (the sign-in)", async () => {
    const signIn = new Hono<AppEnv>().get("/options", (c) => c.json({ google: true }));
    const { request } = await testApp({
      publicRoutes: { "../login/publicRoutes.ts": { publicRoutes: signIn } },
    });
    const response = await request("/api/login/options", { headers: { Cookie: "" } });
    expect(await response.json()).toEqual({ google: true });
  });

  it("ADR-0028 §7: a path that does not exist answers 404 in the error format", async () => {
    const { request } = await testApp();
    const response = await request("/nothing", { method: "POST" });
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ code: "not_found", message: "Nothing here." });
  });

  it("ADR-0046 §3: a server failure answers 500 without its details, from one central place", async () => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/broken", { method: "POST" });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      code: "server_failure",
      message: "The server could not answer.",
    });
  });

  it.each([
    ["the current version", String(apiVersion), 200],
    ["the previous version", String(apiVersion - 1), 200],
    ["no version (health check, event stream)", "", 200],
    ["an older version", String(apiVersion - 2), 426],
    ["a version this server does not know", String(apiVersion + 1), 426],
  ])("RF-GE-04, ADR-0041 §3: a client with %s gets %s", async (_, version, status) => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/screen", { headers: { "X-Api-Version": version } });
    expect(response.status).toBe(status);
  });

  it("ADR-0028 §5: a screen read again with nothing changed answers 304 without a body", async () => {
    const { request } = await testApp(withProbe);
    const first = await request("/api/probe/screen");
    const etag = first.headers.get("ETag") ?? "";
    expect(etag).not.toBe("");
    const again = await request("/api/probe/screen", { headers: { "If-None-Match": etag } });
    expect(again.status).toBe(304);
    expect(await again.text()).toBe("");
  });
});

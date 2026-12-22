// The server's common answers (ADR-0028, ADR-0041): health, the routes, and each check of the request-guard module in
// its place in the chain (ADR-0054 §1); the module's own tests try each check in full.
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

  it("ADR-0046 §3: the central error handler is in place: a server failure answers 500 without its details", async () => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/broken", { method: "POST" });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      code: "server_failure",
      message: "The server could not answer.",
    });
  });

  it("RF-GE-04, ADR-0041 §3: a client with an older version gets 426 and reloads", async () => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/screen", {
      headers: { "X-Api-Version": String(apiVersion - 2) },
    });
    expect(response.status).toBe(426);
  });

  it("RNF-29: a refusal for lack of session is never kept in the browser's cache either", async () => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/screen", { headers: { Cookie: "" } });
    expect(response.status).toBe(401);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("ADR-0028 §6: an action retried with its Idempotency-Key gets the first answer and runs once", async () => {
    let runs = 0;
    const counter = new Hono<AppEnv>().post("/charge", (c) => c.json({ run: (runs += 1) }, 201));
    const { request } = await testApp({ routes: { "../probe/routes.ts": { routes: counter } } });
    const charge = { method: "POST", headers: { "Idempotency-Key": "k1" } };
    await request("/api/probe/charge", charge);
    const retry = await request("/api/probe/charge", charge);
    expect(retry.status).toBe(201);
    expect(await retry.json()).toEqual({ run: 1 });
    expect(runs).toBe(1);
  });
});

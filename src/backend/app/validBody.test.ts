// An action's body is validated once, at the entry, against its schema (ADR-0028 §3, ADR-0046 §3).
import { Hono } from "hono";
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import type { AppEnv } from "./appEnv";
import { testApp } from "./testApp";
import { validBody } from "./validBody";

const probe = new Hono<AppEnv>().post("/action", async (c) =>
  c.json(await validBody(c, v.object({ count: v.number() }))),
);
const withProbe = { routes: { "../probe/routes.ts": { routes: probe } } };

describe("validBody", () => {
  it("ADR-0028 §3: a body that matches its schema reaches the action", async () => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/action", { method: "POST", body: '{"count":2}' });
    expect(await response.json()).toEqual({ count: 2 });
  });

  it.each([
    ["does not match", '{"count":"two"}'],
    ["is not JSON", "count=2"],
  ])("ADR-0046 §3: a body that %s answers 400", async (_, body) => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/action", { method: "POST", body });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: "invalid_body",
      message: "The request does not have the expected data.",
    });
  });
});

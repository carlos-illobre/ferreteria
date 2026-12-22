// Idempotency-Key (ADR-0028 §6, ADR-0054 §2): what Ferrebress adds to the request-guard module's, whose own tests try
// the mechanism: a refusal that asks to confirm who acts frees the key (RF-US-29).
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { allow } from "./access";
import type { AppEnv } from "./appEnv";
import { confirmedNow } from "./confirmFixtures";
import { testApp } from "./testApp";

// A made-up change of power that counts how many times it really ran.
const probeWith = (state: { runs: number }): Hono<AppEnv> =>
  new Hono<AppEnv>().post("/power", allow("fixed.giveAdmin"), (c) => {
    state.runs += 1;
    return c.json({ given: true });
  });
const power = { method: "POST", headers: { "Idempotency-Key": "k9" } };

describe("idempotency", () => {
  it("RF-US-29: a refusal that asks to confirm frees the key: once confirmed, the same request runs", async () => {
    const state = { runs: 0 };
    const app = await testApp({ routes: { "../probe/routes.ts": { routes: probeWith(state) } } });
    const first = await app.request("/api/probe/power", power);
    expect(await first.json()).toMatchObject({ code: "confirm_needed" });
    await confirmedNow(app);
    const again = await app.request("/api/probe/power", power);
    expect(await again.json()).toEqual({ given: true });
    expect(state.runs).toBe(1);
  });
});

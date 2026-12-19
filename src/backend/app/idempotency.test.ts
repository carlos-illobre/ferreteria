// Idempotency-Key (ADR-0028 §6): an action retried on a shaky network runs once.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { allow } from "./access";
import type { AppEnv } from "./appEnv";
import { confirmedNow } from "./confirmFixtures";
import { testApp } from "./testApp";

// A made-up action that counts how many times it really ran.
const probeWith = (state: { runs: number; fail?: boolean; wait?: Promise<void> }): Hono<AppEnv> =>
  new Hono<AppEnv>()
    .post("/charge", async (c) => {
      state.runs += 1;
      await state.wait;
      if (state.fail) throw new Error("database locked");
      return c.json({ run: state.runs }, 201);
    })
    .put("/charge", (c) => {
      state.runs += 1;
      return c.json({ run: state.runs });
    })
    .post("/refund", (c) => {
      state.runs += 1;
      return c.json({ refunded: true });
    })
    .post("/power", allow("fixed.giveAdmin"), (c) => {
      state.runs += 1;
      return c.json({ given: true });
    });
const withProbe = (probe: Hono<AppEnv>): Parameters<typeof testApp>[0] => ({
  routes: { "../probe/routes.ts": { routes: probe } },
});
const charge = (key: string): RequestInit => ({ method: "POST", headers: { "Idempotency-Key": key } });

describe("idempotency", () => {
  it("ADR-0028 §6: the same action retried with its key gets the first answer and runs once", async () => {
    const state = { runs: 0 };
    const { request } = await testApp(withProbe(probeWith(state)));
    const first = await request("/api/probe/charge", charge("k1"));
    const retry = await request("/api/probe/charge", charge("k1"));
    expect([first.status, retry.status]).toEqual([201, 201]);
    expect(await retry.json()).toEqual({ run: 1 });
    expect(state.runs).toBe(1);
  });

  it("ADR-0028 §6: another key is another action", async () => {
    const state = { runs: 0 };
    const { request } = await testApp(withProbe(probeWith(state)));
    await request("/api/probe/charge", charge("k1"));
    expect(await (await request("/api/probe/charge", charge("k2"))).json()).toEqual({ run: 2 });
  });

  it("ADR-0028 §6: an action without its key is refused", async () => {
    const state = { runs: 0 };
    const { request } = await testApp(withProbe(probeWith(state)));
    const response = await request("/api/probe/charge", charge(""));
    expect(response.status).toBe(400);
    expect(state.runs).toBe(0);
  });

  it("ADR-0028 §6: a retry while the first try still runs gets 409, not a second sale", async () => {
    let finish = (): void => undefined;
    const state = { runs: 0, wait: new Promise<void>((resolve) => (finish = resolve)) };
    const { request } = await testApp(withProbe(probeWith(state)));
    const first = request("/api/probe/charge", charge("k1"));
    const retry = await request("/api/probe/charge", charge("k1"));
    finish();
    expect(retry.status).toBe(409);
    expect((await first).status).toBe(201);
    expect(state.runs).toBe(1);
  });

  it("ADR-0028 §6: after a server failure the retry runs again", async () => {
    const state = { runs: 0, fail: true };
    const { request } = await testApp(withProbe(probeWith(state)));
    expect((await request("/api/probe/charge", charge("k1"))).status).toBe(500);
    state.fail = false;
    expect(await (await request("/api/probe/charge", charge("k1"))).json()).toEqual({ run: 2 });
  });

  it("ADR-0028 §6: the answer is kept 24 h; after that the key is free again", async () => {
    const state = { runs: 0 };
    const { request, setNow } = await testApp(withProbe(probeWith(state)));
    await request("/api/probe/charge", charge("k1"));
    setNow("2026-12-17T15:00:00.000Z");
    expect(await (await request("/api/probe/charge", charge("k1"))).json()).toEqual({ run: 1 });
    setNow("2026-12-17T15:00:00.001Z");
    expect(await (await request("/api/probe/charge", charge("k1"))).json()).toEqual({ run: 2 });
  });

  it("ADR-0028 §6: a key already used for another action or method is refused, and that action does not run", async () => {
    const state = { runs: 0 };
    const { request } = await testApp(withProbe(probeWith(state)));
    await request("/api/probe/charge", charge("k1"));
    const refund = await request("/api/probe/refund", charge("k1"));
    const put = await request("/api/probe/charge", { ...charge("k1"), method: "PUT" });
    expect([refund.status, put.status]).toEqual([422, 422]);
    expect(await refund.json()).toMatchObject({ code: "idempotency_key_reused" });
    expect(state.runs).toBe(1);
    expect(await (await request("/api/probe/charge", charge("k1"))).json()).toEqual({ run: 1 });
  });

  it("RF-US-29: a refusal that asks to confirm frees the key: once confirmed, the same request runs", async () => {
    const state = { runs: 0 };
    const app = await testApp(withProbe(probeWith(state)));
    const first = await app.request("/api/probe/power", charge("k9"));
    expect(await first.json()).toMatchObject({ code: "confirm_needed" });
    await confirmedNow(app);
    const again = await app.request("/api/probe/power", charge("k9"));
    expect(await again.json()).toEqual({ given: true });
    expect(state.runs).toBe(1);
  });
});

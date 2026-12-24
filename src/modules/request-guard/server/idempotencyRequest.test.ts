// S6 SRV-5 (ADR-0028 §6, RF-PN-06): an Idempotency-Key answers only the very request it was first used for: the same
// method, the whole address with its query, and the same body. Anything else with that key is refused (422), never
// answered with another request's answer.
import { describe, expect, it } from "vitest";
import { guardTestDb, testHost, userHeader } from "./guardFixtures";
import { createIdempotency } from "./idempotency";

const hostWith = async (probe: { runs: number }) => {
  const db = await guardTestDb();
  const now = new Date("2026-12-16T15:00:00.000Z");
  const app = testHost()
    .use(
      createIdempotency({
        dbOf: () => db,
        userIdOf: (c) => c.req.header(userHeader) ?? "u1",
        nowOf: () => now,
      }),
    )
    .post("/refund", (c) => c.json({ run: (probe.runs += 1) }))
    .post("/stream", async (c) => {
      await new Response(c.req.raw.body).text();
      return c.json({ run: (probe.runs += 1) });
    })
    .post("/save", async (c) => {
      await c.req.arrayBuffer();
      return c.json({ run: (probe.runs += 1), query: c.req.query("id") ?? null });
    });
  const send = (path: string, key: string, init: { headers?: Record<string, string>; body?: string } = {}) =>
    app.request(path, { method: "POST", ...init, headers: { "Idempotency-Key": key, ...init.headers } });
  return { send };
};

describe("idempotency: the request a key belongs to", () => {
  it("S6 SRV-5: the key is bound to the whole address: another diagram with the same key is refused, not answered", async () => {
    const probe = { runs: 0 };
    const { send } = await hostWith(probe);
    const file = { headers: { "Content-Type": "application/vnd.bpmn+xml" }, body: "<a/>" };
    expect(await (await send("/save?id=A", "k1", file)).json()).toEqual({ run: 1, query: "A" });
    expect((await send("/save?id=B", "k1", file)).status).toBe(422);
    expect(await (await send("/save?id=A", "k1", file)).json()).toEqual({ run: 1, query: "A" });
    expect(probe.runs).toBe(1);
  });
  it("S6 SRV-5: and to its body: a file or a JSON body that changed is another request", async () => {
    const probe = { runs: 0 };
    const { send } = await hostWith(probe);
    const file = (body: string) => ({ headers: { "Content-Type": "application/vnd.bpmn+xml" }, body });
    await send("/save?id=A", "k1", file("<a/>"));
    expect((await send("/save?id=A", "k1", file("<a/><b/>"))).status).toBe(422);
    expect((await send("/save?id=A", "k1", file("<b/>"))).status).toBe(422);
    const json = (body: string) => ({ headers: { "Content-Type": "application/json" }, body });
    await send("/refund", "k2", json('{"amount":1}'));
    expect((await send("/refund", "k2", json('{"amount":2}'))).status).toBe(422);
    expect((await send("/refund", "k2", json('{"amount":1}'))).status).toBe(200);
    expect(probe.runs).toBe(2);
  });
  it("S6 SRV-5: a body the action read on its own cannot be compared: its retry is refused, never answered blindly", async () => {
    const probe = { runs: 0 };
    const { send } = await hostWith(probe);
    const file = { headers: { "Content-Type": "application/vnd.bpmn+xml" }, body: "<a/>" };
    expect((await send("/stream", "k1", file)).status).toBe(200);
    expect((await send("/stream", "k1", file)).status).toBe(422);
    expect(probe.runs).toBe(1);
  });
});

// The fingerprint of a JSON body (S6 SRV-5) is read before the routes; a route with a body cap of its own
// (hono/body-limit, as /api/anomalies/screenError has) still reads the body after it, and its cap still refuses a
// body that is too big. Any next route with its own cap is covered by this.
import { bodyLimit } from "hono/body-limit";
import { describe, expect, it } from "vitest";
import { guardTestDb, testHost, userHeader } from "./guardFixtures";
import { createIdempotency } from "./idempotency";

const hostWith = async () => {
  const db = await guardTestDb();
  const app = testHost()
    .use(
      createIdempotency({
        dbOf: () => db,
        userIdOf: (c) => c.req.header(userHeader) ?? "u1",
        nowOf: () => new Date("2026-12-16T15:00:00.000Z"),
      }),
    )
    .post("/report", bodyLimit({ maxSize: 64, onError: (c) => c.json({ kept: false }, 200) }), async (c) =>
      c.json({ kept: true, report: await c.req.json() }),
    );
  return (body: string, key: string = crypto.randomUUID()) =>
    app.request("/report", {
      method: "POST",
      body,
      headers: { "Idempotency-Key": key, "Content-Type": "application/json" },
    });
};

describe("idempotency and a route's own body cap", () => {
  it("S6 SRV-5 RF-AN-07: the route still reads the JSON body after the fingerprint", async () => {
    const send = await hostWith();
    const answer = await send('{"where":"Vender"}');
    expect(answer.status).toBe(200);
    expect(await answer.json()).toEqual({ kept: true, report: { where: "Vender" } });
  });

  it("S6 SRV-5 RF-AN-07: and its own cap still refuses a body too big for it", async () => {
    const send = await hostWith();
    expect(await (await send(JSON.stringify({ where: "x".repeat(100) }))).json()).toEqual({ kept: false });
  });

  it("S6 SRV-5: a retry with its key gets the first answer, through the route's cap", async () => {
    const send = await hostWith();
    const first = await (await send('{"where":"Caja"}', "k1")).json();
    expect(await (await send('{"where":"Caja"}', "k1")).json()).toEqual(first);
  });
});

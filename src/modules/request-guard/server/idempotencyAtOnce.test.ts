// ADR-0028 §6: two tries of the same action at once run it once: the other one is told that it is still running. Each
// request reads its body before it takes the key, so the order they were sent in does not say which one gets it.
import { describe, expect, it } from "vitest";
import { guardTestDb, testHost } from "./guardFixtures";
import { createIdempotency } from "./idempotency";

// A made-up host whose sale keeps running until finish(); running resolves once a sale started, with its key held.
const hostWith = async (): Promise<{
  send: () => Promise<Response>;
  sales: () => number;
  running: Promise<unknown>;
  finish: () => void;
}> => {
  const db = await guardTestDb();
  let sales = 0;
  let started = (): void => undefined;
  let finish = (): void => undefined;
  const running = new Promise<void>((resolve) => (started = resolve));
  const finished = new Promise<void>((resolve) => (finish = resolve));
  const app = testHost()
    .use(createIdempotency({ dbOf: () => db, userIdOf: () => "u1", nowOf: () => new Date(0) }))
    .post("/charge", async (c) => {
      sales += 1;
      started();
      await finished;
      return c.json({ sales }, 201);
    });
  const send = async (): Promise<Response> =>
    app.request("/charge", { method: "POST", headers: { "Idempotency-Key": "k1" } });
  return { send, sales: () => sales, running, finish };
};

describe("idempotency, two tries at once", () => {
  it("ADR-0028 §6: a retry while the first try still runs gets 409, not a second sale", async () => {
    const { send, sales, running, finish } = await hostWith();
    const first = send();
    await running;
    const retry = await send();
    finish();
    expect(retry.status).toBe(409);
    expect(await retry.json()).toMatchObject({ code: "idempotency_in_progress" });
    expect((await first).status).toBe(201);
    expect(sales()).toBe(1);
  });

  it("ADR-0028 §6: two tries sent together make one sale, whichever takes the key", async () => {
    const { send, sales, finish } = await hostWith();
    const tries = [send(), send()];
    // The one that sells waits for finish(): the first answer is the other's.
    expect((await Promise.race(tries)).status).toBe(409);
    finish();
    expect((await Promise.all(tries)).map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(sales()).toBe(1);
  });
});

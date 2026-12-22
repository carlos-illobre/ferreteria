// Idempotency-Key (ADR-0028 §6, ADR-0054 §2): an action retried on a shaky network runs once; RF-US-29: a refusal the
// host names (freesKey) frees the key, so the same request runs once the person did what was asked.
import { describe, expect, it } from "vitest";
import { HostRefusal, guardTestDb, isAskAgain, testHost, userHeader } from "./guardFixtures";
import { createIdempotency } from "./idempotency";

interface Probe {
  runs: number;
  fail?: boolean;
  wait?: Promise<void>;
  confirmed?: boolean;
}

// A made-up host whose actions count how many times they really ran.
const hostWith = async (
  probe: Probe,
  freesKey: ((error: Error) => boolean) | null = isAskAgain,
): Promise<{ send: Send; setNow: (iso: string) => void }> => {
  const db = await guardTestDb();
  let now = new Date("2026-12-16T15:00:00.000Z");
  const app = testHost()
    .use(
      createIdempotency({
        dbOf: () => db,
        userIdOf: (c) => c.req.header(userHeader) ?? "u1",
        nowOf: () => now,
        ...(freesKey ? { freesKey } : {}),
      }),
    )
    .get("/charge", (c) => c.json({ runs: probe.runs }))
    .post("/charge", async (c) => {
      probe.runs += 1;
      await probe.wait;
      if (probe.fail) throw new Error("database locked");
      return c.json({ run: probe.runs }, 201);
    })
    .put("/charge", (c) => c.json({ run: (probe.runs += 1) }))
    .post("/refund", (c) => c.json({ run: (probe.runs += 1) }))
    .post("/power", (c) => {
      if (!probe.confirmed) throw new HostRefusal("ask_again");
      return c.json({ run: (probe.runs += 1) });
    })
    .post("/forbidden", () => {
      throw new HostRefusal("forbidden");
    });
  const send: Send = async (path, key, init = {}) =>
    app.request(path, { method: "POST", ...init, headers: { "Idempotency-Key": key, ...init.headers } });
  return { send, setNow: (iso) => (now = new Date(iso)) };
};
type Send = (
  path: string,
  key: string,
  init?: { method?: string; headers?: Record<string, string> },
) => Promise<Response>;

describe("idempotency", () => {
  it("ADR-0028 §6: the same action retried with its key gets the first answer and runs once", async () => {
    const probe = { runs: 0 };
    const { send } = await hostWith(probe);
    const first = await send("/charge", "k1");
    const retry = await send("/charge", "k1");
    expect([first.status, retry.status]).toEqual([201, 201]);
    expect(await retry.json()).toEqual({ run: 1 });
    expect(probe.runs).toBe(1);
  });

  it("ADR-0028 §6: another key, or the same key of another user, is another action", async () => {
    const probe = { runs: 0 };
    const { send } = await hostWith(probe);
    await send("/charge", "k1");
    expect(await (await send("/charge", "k2")).json()).toEqual({ run: 2 });
    expect(await (await send("/charge", "k1", { headers: { [userHeader]: "u2" } })).json()).toEqual({
      run: 3,
    });
  });

  it("ADR-0028 §2: a read needs no key", async () => {
    const { send } = await hostWith({ runs: 0 });
    expect((await send("/charge", "", { method: "GET" })).status).toBe(200);
  });

  it("ADR-0028 §6: an action without its key is refused and does not run", async () => {
    const probe = { runs: 0 };
    const { send } = await hostWith(probe);
    const response = await send("/charge", "");
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "idempotency_key_missing" });
    expect(probe.runs).toBe(0);
  });

  it("ADR-0028 §6: a retry while the first try still runs gets 409, not a second sale", async () => {
    let finish = (): void => undefined;
    const probe = { runs: 0, wait: new Promise<void>((resolve) => (finish = resolve)) };
    const { send } = await hostWith(probe);
    const first = send("/charge", "k1");
    const retry = await send("/charge", "k1");
    finish();
    expect(retry.status).toBe(409);
    expect(await retry.json()).toMatchObject({ code: "idempotency_in_progress" });
    expect((await first).status).toBe(201);
    expect(probe.runs).toBe(1);
  });

  it("ADR-0028 §6: a key already used for another action or method is refused, and that action does not run", async () => {
    const probe = { runs: 0 };
    const { send } = await hostWith(probe);
    await send("/charge", "k1");
    const refund = await send("/refund", "k1");
    const put = await send("/charge", "k1", { method: "PUT" });
    expect([refund.status, put.status]).toEqual([422, 422]);
    expect(await refund.json()).toMatchObject({ code: "idempotency_key_reused" });
    expect(probe.runs).toBe(1);
    expect(await (await send("/charge", "k1")).json()).toEqual({ run: 1 });
  });

  it("ADR-0028 §6: after a server failure the retry runs again", async () => {
    const probe = { runs: 0, fail: true };
    const { send } = await hostWith(probe);
    expect((await send("/charge", "k1")).status).toBe(500);
    probe.fail = false;
    expect(await (await send("/charge", "k1")).json()).toEqual({ run: 2 });
  });

  it("ADR-0028 §6: the answer is kept 24 h; after that the key is free again", async () => {
    const probe = { runs: 0 };
    const { send, setNow } = await hostWith(probe);
    await send("/charge", "k1");
    setNow("2026-12-17T15:00:00.000Z");
    expect(await (await send("/charge", "k1")).json()).toEqual({ run: 1 });
    setNow("2026-12-17T15:00:00.001Z");
    expect(await (await send("/charge", "k1")).json()).toEqual({ run: 2 });
  });

  it("RF-US-29: a refusal that freesKey names frees the key: once done, the same request runs", async () => {
    const probe: Probe = { runs: 0 };
    const { send } = await hostWith(probe);
    expect(await (await send("/power", "k9")).json()).toMatchObject({ code: "ask_again" });
    probe.confirmed = true;
    expect(await (await send("/power", "k9")).json()).toEqual({ run: 1 });
  });

  it.each([
    {
      refusal: "a refusal freesKey does not name",
      path: "/forbidden",
      freesKey: isAskAgain,
      code: "forbidden",
    },
    { refusal: "without freesKey, any refusal", path: "/power", freesKey: null, code: "ask_again" },
  ])("ADR-0028 §6: $refusal is kept and answered again without running", async ({ path, freesKey, code }) => {
    const probe: Probe = { runs: 0 };
    const { send } = await hostWith(probe, freesKey);
    await send(path, "k1");
    probe.confirmed = true;
    const again = await send(path, "k1");
    expect(again.status).toBe(403);
    expect(await again.json()).toMatchObject({ code });
    expect(probe.runs).toBe(0);
  });
});

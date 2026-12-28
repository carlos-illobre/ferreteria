// ADR-0028 §6, RNF-33 (CLK-3): the saved answers of a host whose clock may jump.
import type { Env } from "hono";
import { describe, expect, it } from "vitest";
import { guardTestDb, testHost } from "./guardFixtures";
import { createIdempotency, type IdempotencyOptions } from "./idempotency";

const hostWith = async (options: Pick<IdempotencyOptions<Env>, "forgetBefore" | "limits">) => {
  const db = await guardTestDb();
  let now = new Date("2026-12-16T15:00:00.000Z");
  let runs = 0;
  const app = testHost()
    .use(createIdempotency({ dbOf: () => db, userIdOf: () => "u1", nowOf: () => now, ...options }))
    .post("/charge", (c) => c.json({ run: (runs += 1) }));
  const send = async (path: string, key: string): Promise<Response> =>
    app.request(path, { method: "POST", headers: { "Idempotency-Key": key } });
  return { send, setNow: (iso: string) => void (now = new Date(iso)) };
};

describe("the saved answers and the clock", () => {
  it("CLK-3: a host that does not trust its clock says since when they may be forgotten, or that none may yet", async () => {
    let before: Date | null = null;
    const { send, setNow } = await hostWith({ forgetBefore: async () => before });
    await send("/charge", "k1");
    setNow("2037-12-16T15:00:00.000Z");
    expect(await (await send("/charge", "k1")).json()).toEqual({ run: 1 });
    before = new Date("2026-12-16T15:00:00.001Z");
    expect(await (await send("/charge", "k1")).json()).toEqual({ run: 2 });
  });

  it("RNF-33: with the answers kept full of ones dated ahead, those of now are not the ones to go", async () => {
    const limits = { keyMax: 64, keysPerUser: 2 };
    const { send, setNow } = await hostWith({ forgetBefore: async () => null, limits });
    setNow("2037-12-16T15:00:00.000Z");
    for (const key of ["a1", "a2"]) await send("/charge", key);
    setNow("2026-12-16T15:00:00.000Z");
    expect(await (await send("/charge", "k1")).json()).toEqual({ run: 3 });
    expect(await (await send("/charge", "k1")).json()).toEqual({ run: 3 });
  });
});

// S5 SRV-5 (ADR-0028 §6, ADR-0054 §2): what an account can keep through its keys is bounded: a key is up to keyMax
// letters, digits and hyphens (a UUID is 36), and each account keeps at most keysPerUser answers; past them the
// oldest goes, never a recent one, so a genuine «Reintentar» (seconds or minutes later) still gets its first answer.
import { describe, expect, it } from "vitest";
import { guardTestDb, testHost, userHeader } from "./guardFixtures";
import { createIdempotency } from "./idempotency";

const hostWith = async (probe: { runs: number }) => {
  const db = await guardTestDb();
  let now = new Date("2026-12-16T15:00:00.000Z");
  const app = testHost()
    .use(
      createIdempotency({
        dbOf: () => db,
        userIdOf: (c) => c.req.header(userHeader) ?? "u1",
        nowOf: () => now,
        limits: { keyMax: 64, keysPerUser: 3 },
      }),
    )
    .post("/charge", (c) => c.json({ run: (probe.runs += 1) }));
  const send = (key: string, user = "u1") =>
    app.request("/charge", { method: "POST", headers: { "Idempotency-Key": key, [userHeader]: user } });
  const rows = async (user: string) =>
    (
      await db.selectFrom("idempotency").select("key").where("user_id", "=", user).orderBy("key").execute()
    ).map(({ key }) => key);
  return { send, rows, later: () => (now = new Date(now.getTime() + 1000)) };
};

describe("idempotency limits", () => {
  it.each([
    ["longer than allowed", "k".repeat(65)],
    ["with other characters", "clave con espacios"],
    ["with a control character", "k\u0001"],
  ])("S5 SRV-5: a key %s is refused (400) and keeps nothing", async (_, key) => {
    const probe = { runs: 0 };
    const { send, rows } = await hostWith(probe);
    const answer = await send(key);
    expect(answer.status).toBe(400);
    expect(await answer.json()).toMatchObject({ code: "idempotency_key_invalid" });
    expect(probe.runs).toBe(0);
    expect(await rows("u1")).toEqual([]);
  });

  it("S5 SRV-5: a UUID and a key of 64 are taken", async () => {
    const probe = { runs: 0 };
    const { send } = await hostWith(probe);
    expect((await send(crypto.randomUUID())).status).toBe(200);
    expect((await send("k".repeat(64))).status).toBe(200);
  });

  it("S5 SRV-5: past the answers an account keeps, the oldest goes; a recent retry still gets its first answer", async () => {
    const probe = { runs: 0 };
    const { send, rows, later } = await hostWith(probe);
    for (const key of ["a", "b", "c", "d"]) {
      await send(key);
      later();
    }
    expect(await rows("u1")).toEqual(["b", "c", "d"]);
    expect(await (await send("d")).json()).toEqual({ run: 4 });
    expect(probe.runs).toBe(4);
    await send("x", "u2");
    expect(await rows("u2")).toEqual(["x"]);
  });
});

// When the host takes an account away (ADR-0031 §5, RF-US-31): inside the host's transaction its sessions end but stay
// (its devices then hear account_removed) and its passkeys go; nobody else's.
import { expect, it } from "vitest";
import { testHost } from "./signinFixtures";

it("ADR-0031 §5: an account's sessions end and its passkeys go, in the host's transaction", async () => {
  const host = await testHost();
  host.accounts.set("u2", { email: "usuario2@ejemplo.com", isRemoved: false });
  const { cookie } = await host.enter("u1", "phone");
  const other = await host.enter("u2", "phone");
  const passkey = {
    public_key: "a2V5",
    counter: 0,
    transports: "[]",
    created_at: "2026-12-16T15:00:00.000Z",
  };
  await host.db
    .insertInto("passkey")
    .values([
      { ...passkey, id: "k1", user_id: "u1" },
      { ...passkey, id: "k2", user_id: "u2" },
    ])
    .execute();
  const now = new Date("2026-12-16T15:30:00.000Z");
  await host.db.transaction().execute((trx) => host.signin.endUserSessions(trx, "u1", now));
  host.accounts.set("u1", { email: "usuario1@ejemplo.com", isRemoved: true });
  const sessions = host.db.selectFrom("session").select(["user_id", "expires_at", "unlocked_until"]);
  expect(await sessions.where("user_id", "=", "u1").execute()).toEqual([
    { user_id: "u1", expires_at: now.toISOString(), unlocked_until: now.toISOString() },
  ]);
  expect(await host.db.selectFrom("passkey").select("id").execute()).toEqual([{ id: "k2" }]);
  expect((await host.send("/me", cookie)).status).toBe(401);
  expect((await host.send("/me", other.cookie)).status).toBe(200);
});

// CU-02: the fingerprint the account shows is its last passkey registered; without one, none.
import { expect, it } from "vitest";
import { lastPasskeyAt } from "./lastPasskeyAt";
import { signinTestDb } from "./signinFixtures";

it("CU-02: when the user's last passkey was registered, or null", async () => {
  const db = await signinTestDb();
  const passkey = { user_id: "u1", public_key: "a2V5", counter: 0, transports: "[]" };
  await db
    .insertInto("passkey")
    .values([
      { ...passkey, id: "old", created_at: "2026-11-30T13:00:00.000Z" },
      { ...passkey, id: "new", created_at: "2026-12-03T03:30:00.000Z" },
    ])
    .execute();
  expect(await lastPasskeyAt(db, "u1")).toBe("2026-12-03T03:30:00.000Z");
  expect(await lastPasskeyAt(db, "u2")).toBeNull();
});

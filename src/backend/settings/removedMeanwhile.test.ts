// S11 SRV-2 (RF-US-31, ADR-0058 §5): what a person chose goes with their account, also what arrives while it is being
// taken away: the save already passed the session's check when removing it ends.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { savePreferences } from "./savePreferences";
import { saveShortcuts } from "./saveShortcuts";

const look = { isMotionOn: true, palette: "clay", colorMode: null } as const;

// The two saves, each reaching its transaction right after the account was taken away.
const late = new Hono<AppEnv>().post("/:what", allow.signedIn, async (c) => {
  const { db, session } = c.var;
  await db
    .updateTable("authorized_user")
    .set({ removed_at: "2026-12-16T15:00:00.000Z" })
    .where("id", "=", session.userId)
    .execute();
  return c.json(
    c.req.param("what") === "preferences"
      ? await savePreferences(c, look)
      : await saveShortcuts(c, { choices: [{ action: "sell.charge", keys: "Alt+K" }] }),
  );
});

const kept = async ({ db }: TestApp): Promise<object[]> => [
  ...(await db.selectFrom("user_preference").select("user_id").execute()),
  ...(await db.selectFrom("user_shortcut").select("user_id").execute()),
];

describe("saving while the account is taken away", () => {
  it.each(["preferences", "shortcuts"])(
    "S11 SRV-2: %s: 401 account_removed and nothing stays",
    async (what) => {
      const app = await testApp({ routes: { "../late/routes.ts": { routes: late } } });
      const response = await app.request(`/api/late/${what}`, postJson({}));
      expect([response.status, await response.json()]).toMatchObject([401, { code: "account_removed" }]);
      expect(await kept(app)).toEqual([]);
    },
  );
});

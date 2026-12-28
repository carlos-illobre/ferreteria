// RF-US-13, ADR-0058 §5: what a person chose for themselves (colours, motion, shortcuts) goes with their account and
// does not come back with it (S11 SRV-2, SRV-4).
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";

const updated_at = "2026-12-16T15:00:00.000Z";

// Each one's colours and one shortcut.
const chose = async ({ db }: TestApp, ids: string[]): Promise<void> => {
  const look = { is_motion_on: 1, palette: "steel", color_mode: null, updated_at } as const;
  await db
    .insertInto("user_preference")
    .values(ids.map((user_id) => ({ user_id, ...look })))
    .execute();
  const shortcut = { action: "sell.charge", keys: "Alt+K", updated_at };
  await db
    .insertInto("user_shortcut")
    .values(ids.map((user_id) => ({ user_id, ...shortcut })))
    .execute();
};

const whoChose = async ({ db }: TestApp): Promise<{ preferences: string[]; shortcuts: string[] }> => ({
  preferences: (await db.selectFrom("user_preference").select("user_id").execute()).map(
    ({ user_id }) => user_id,
  ),
  shortcuts: (await db.selectFrom("user_shortcut").select("user_id").execute()).map(({ user_id }) => user_id),
});

const change = async (
  { request }: TestApp,
  action: "addUser" | "removeUser",
  email: string,
): Promise<void> => {
  expect((await request(`/api/admin/${action}`, postJson({ email }))).status).toBe(200);
};

describe("what a person chose, and their account", () => {
  it("S11 SRV-4: removing the account deletes its colours and its shortcuts, nobody else's", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "usuario2" });
    await chose(app, ["usuario2", app.userId]);
    await change(app, "removeUser", email);
    expect(await whoChose(app)).toEqual({ preferences: [app.userId], shortcuts: [app.userId] });
  });

  it("S11 SRV-2: authorized again, nothing chosen before comes back, whatever was left", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "usuario2" });
    await change(app, "removeUser", email);
    await chose(app, ["usuario2"]);
    await change(app, "addUser", email);
    expect(await whoChose(app)).toEqual({ preferences: [], shortcuts: [] });
  });

  it("S11 SRV-2: authorizing someone who is in takes nothing of theirs", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "usuario2" });
    await chose(app, ["usuario2"]);
    await change(app, "addUser", email);
    expect(await whoChose(app)).toEqual({ preferences: ["usuario2"], shortcuts: ["usuario2"] });
  });
});

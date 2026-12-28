// Each person's shortcuts against the real server (CU-24 part B, RF-TE-26, RF-TE-28, RF-TE-35, RNF-30;
// ADR-0058 §5): only their own, the same on every computer, bounded.
import { describe, expect, it } from "vitest";
import { addSession } from "@backend/app/eventsFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { maxChoices } from "@modules/shortcuts/shared/choicesSchema";
import type { Shortcuts } from "@shared/settings/types";

const path = "/api/settings/shortcuts";
const choices = [
  { action: "sell.charge", keys: "Alt+K" },
  { action: "sell.scan", keys: null },
];
const read = async ({ request }: TestApp, init?: RequestInit): Promise<Shortcuts> =>
  (await (await request(path, init)).json()) as Shortcuts;
const save = (app: TestApp, body: unknown, headers: Record<string, string> = {}): Promise<Response> =>
  Promise.resolve(app.request(path, postJson(body, headers)));

// Someone else, signed in on another computer.
const signInOther = async (app: TestApp): Promise<Record<string, string>> => {
  const now = "2026-12-16T15:00:00.000Z";
  await app.db
    .insertInto("authorized_user")
    .values({ id: "other", email: "other@example.com", created_at: now })
    .execute();
  return addSession(app, "computer", "other");
};

describe("the shortcuts of each person", () => {
  it("RF-TE-28: who changed nothing has nothing saved", async () => {
    expect(await read(await testApp())).toEqual({ choices: [] });
  });

  it("RF-TE-26: what they changed comes back on another computer", async () => {
    const app = await testApp();
    expect(await (await save(app, { choices })).json()).toEqual({ choices });
    expect(await read(app)).toEqual({ choices });
    expect(await read(app, { headers: await addSession(app, "computer") })).toEqual({ choices });
  });

  it("ADR-0058 §5: the list sent replaces the one there was: changed, taken away and back to the start", async () => {
    const app = await testApp();
    await save(app, { choices });
    const next = [
      { action: "app.menu", keys: "Alt+9" },
      { action: "sell.charge", keys: "Alt+J" },
    ];
    await save(app, { choices: next });
    expect(await read(app)).toEqual({ choices: next });
    await save(app, { choices: [] });
    expect(await read(app)).toEqual({ choices: [] });
  });

  it("ADR-0058 §5: an action the table does not have is kept: the server does not know the table", async () => {
    const app = await testApp();
    const gone = [{ action: "gone.thing", keys: "Alt+K" }];
    await save(app, { choices: gone });
    expect(await read(app)).toEqual({ choices: gone });
  });

  it("RF-TE-35: nobody reads nor changes someone else's: the account is the session's, whatever the body says", async () => {
    const app = await testApp();
    const other = await signInOther(app);
    await save(app, { choices });
    expect(await read(app, { headers: other })).toEqual({ choices: [] });
    const theirs = [{ action: "sell.charge", keys: "Alt+M" }];
    await save(app, { choices: theirs, userId: app.userId, user_id: app.userId }, other);
    expect(await read(app)).toEqual({ choices });
    expect(await read(app, { headers: other })).toEqual({ choices: theirs });
  });

  it.each<[string, unknown]>([
    [
      "more than maxChoices",
      { choices: Array.from({ length: maxChoices + 1 }, (_, i) => ({ action: `a.b${i}`, keys: null })) },
    ],
    ["an id of more than 60 letters", { choices: [{ action: `a.${"b".repeat(59)}`, keys: null }] }],
    ["the browser's key", { choices: [{ action: "sell.charge", keys: "Alt+D" }] }],
    ["an action twice", { choices: [choices[0], choices[0]] }],
    ["no list", {}],
  ])("RNF-30: %s: 400 and nothing changes", async (_, body) => {
    const app = await testApp();
    await save(app, { choices });
    expect((await save(app, body)).status).toBe(400);
    expect(await read(app)).toEqual({ choices });
  });

  it("RNF-30, S11 SRV-1: maxChoices fit", async () => {
    const app = await testApp();
    const many = Array.from({ length: maxChoices }, (_, i) => ({ action: `a.b${i}`, keys: null }));
    expect((await save(app, { choices: many })).status).toBe(200);
    expect((await read(app)).choices).toHaveLength(maxChoices);
  });
});

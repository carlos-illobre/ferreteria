// RF-US-15, RF-US-19, RF-US-29, ADR-0049 §3.3 (plan T3): every route of the secrets screen asks for secrets.manage
// (exclusive) and its actions for a confirmation of who acts; «prepare» only that, so the value never waits on the
// device (ADR-0049 §3.1). A value out of its rules is refused before anything is tested (RNF-30).
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { deleteToken, fakeGithub, saveToken, savedToken, secretsApp } from "./secretsFixtures";

afterEach(() => {
  vi.unstubAllGlobals();
});

const prepare = postJson({});

describe("who may touch the secrets", () => {
  it("RF-US-29: without confirming who acts, prepare, save and delete answer confirm_needed and nothing changes", async () => {
    const app = await secretsApp();
    const fetcher = fakeGithub();
    await app.db.updateTable("session").set({ confirmed_until: null }).execute();
    const answers = [
      await app.request("/api/secrets/prepare", prepare),
      await saveToken(app),
      await deleteToken(app),
    ];
    for (const answer of answers)
      expect(await answer.json()).toMatchObject({ code: "confirm_needed", permission: "secrets.manage" });
    expect([fetcher.mock.calls.length, await savedToken(app)]).toEqual([0, undefined]);
    expect((await app.request("/api/secrets/secrets")).status).toBe(200);
  });

  it("RF-US-29: confirmed, prepare answers that the value may go", async () => {
    const app = await secretsApp();
    expect(await (await app.request("/api/secrets/prepare", prepare)).json()).toEqual({ isReady: true });
  });

  it("RF-US-19: without secrets.manage, the screen and every action answer 403", async () => {
    const app = await secretsApp();
    fakeGithub();
    await holdOnly(app, ["params.edit"]);
    const answers = [await app.request("/api/secrets/secrets"), await saveToken(app), await deleteToken(app)];
    for (const answer of answers)
      expect(await answer.json()).toMatchObject({ code: "no_permission", permission: "secrets.manage" });
    expect(await savedToken(app)).toBeUndefined();
  });

  it.each([
    ["empty", ""],
    ["with spaces", "github pat"],
    ["longer than its maximum", "x".repeat(256)],
  ])("RNF-30: a value %s is refused (400) before GitHub is asked", async (_, value) => {
    const app = await secretsApp();
    const fetcher = fakeGithub();
    expect((await saveToken(app, value)).status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

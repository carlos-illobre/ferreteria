// What arrives a moment after its permission was taken away (S5 UI-1, RF-AU-11, RF-US-24): refused as any other, but no
// suspicious request; only for the seconds of securityLimits, only what the account really held, never an exclusive one.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionId } from "@modules/access/shared/types";
import { confirmedNow } from "./confirmFixtures";
import { addSession } from "./eventsFixtures";
import { storedFailures } from "./failuresFixtures";
import { postJson } from "./postJson";
import { addPerson } from "./roleFixtures";
import { testApp, type TestApp } from "./testApp";

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const roleWith = async (app: TestApp, id: string, permissions: PermissionId[]): Promise<void> => {
  const created_at = "2026-12-16T15:00:00.000Z";
  await app.db
    .insertInto("role")
    .values({ id, name: id, name_key: id, description: "", version: 1, created_at })
    .execute();
  await app.db
    .insertInto("role_permission")
    .values(permissions.map((permission) => ({ role_id: id, permission })))
    .execute();
};

const editRole = (app: TestApp, permissions: PermissionId[], version = 1): Promise<Response> =>
  app.request(
    "/api/roles/save",
    postJson({ id: "turno", version, name: "turno", description: "", permissions }),
  );

// usuario2 with one role; the test's own account changes it. What usuario2 asks for next.
const world = async (permissions: PermissionId[]) => {
  const app = await testApp();
  await confirmedNow(app);
  await roleWith(app, "turno", permissions);
  const email = await addPerson(app, { id: "usuario2", roles: ["turno"] });
  const headers = await addSession(app, "computer", "usuario2");
  return {
    app,
    ask: async (path: string) => (await app.request(path, postJson({}, headers))).status,
    take: (roleId = "turno") => app.request("/api/admin/takeRole", postJson({ email, roleId })),
  };
};

describe("a permission just lost", () => {
  it("S5 UI-1: by taking the role, what needed it is refused and accuses nobody, for a minute", async () => {
    const { app, ask, take } = await world(["anomalies.view", "anomalies.resolve"]);
    expect((await take()).status).toBe(200);
    app.setNow("2026-12-16T15:00:59.000Z");
    expect(await ask("/api/anomalies/resolve")).toBe(403);
    expect(await storedFailures(app)).toEqual([]);
    expect(vi.mocked(console.warn).mock.calls).toEqual([
      [expect.stringContaining("with a permission just lost")],
    ]);
    app.setNow("2026-12-16T15:01:00.000Z");
    expect(await ask("/api/anomalies/resolve")).toBe(403);
    expect(await storedFailures(app)).toHaveLength(1);
  });

  it("S11, RF-AU-11: taken with the server's clock ahead, it excuses nobody until the clock catches up again", async () => {
    const { app, ask, take } = await world(["anomalies.view", "anomalies.resolve"]);
    app.setNow("2026-12-16T18:00:00.000Z");
    expect((await take()).status).toBe(200);
    app.setNow("2026-12-16T15:02:00.000Z");
    expect(await ask("/api/anomalies/resolve")).toBe(403);
    expect(await storedFailures(app)).toHaveLength(1);
  });

  it("S5 UI-1: also when the route takes any of several and the one lost is not the first", async () => {
    const { app, ask, take } = await world(["anomalies.errors"]);
    await take();
    expect(await ask("/api/anomalies/resolve")).toBe(403);
    expect(await storedFailures(app)).toEqual([]);
  });

  it("S5 UI-1: by changing the role, only what it no longer gives", async () => {
    const { app, ask } = await world(["sell.charge", "count.save"]);
    expect((await editRole(app, ["count.save"])).status).toBe(200);
    expect(await ask("/api/sell/charge")).toBe(403);
    expect(await storedFailures(app)).toEqual([]);
  });

  it("S5 UI-1: another change later brings back nothing of the first one", async () => {
    const { app, ask } = await world(["sell.charge", "count.save"]);
    await editRole(app, ["count.save"]);
    app.setNow("2026-12-16T15:02:00.000Z");
    expect((await editRole(app, ["lists.view", "lists.import"], 2)).status).toBe(200);
    expect(await ask("/api/count/save")).toBe(403);
    expect(await storedFailures(app)).toEqual([]);
    expect(await ask("/api/sell/charge")).toBe(403);
    expect(await storedFailures(app)).toHaveLength(1);
  });

  it("S5 UI-1: by deleting the role", async () => {
    const { app, ask } = await world(["sell.charge"]);
    expect(
      (
        await app.request(
          "/api/roles/delete",
          postJson({ id: "turno", version: 1, people: 1, holders: null }),
        )
      ).status,
    ).toBe(200);
    expect(await ask("/api/sell/charge")).toBe(403);
    expect(await storedFailures(app)).toEqual([]);
  });

  it("RF-AU-11: what the account never held is as suspicious as ever, also right after", async () => {
    const { app, ask, take } = await world(["sell.charge"]);
    await take();
    expect(await ask("/api/admin/params")).toBe(403);
    expect(await storedFailures(app)).toMatchObject([{ user_id: "usuario2" }]);
  });

  it("RF-AU-11: an exclusive one just lost is suspicious all the same", async () => {
    const { app, ask, take } = await world(["sell.charge"]);
    await app.db.insertInto("user_role").values({ user_id: "usuario2", role_id: "superAdmin" }).execute();
    expect((await take("superAdmin")).status).toBe(200);
    expect(await ask("/api/secrets/save")).toBe(403);
    expect(await storedFailures(app)).toMatchObject([{ user_id: "usuario2" }]);
  });
});

// A refusal of what the screens never offer nor send opens «Pedido que la pantalla no ofrece» (CU-03, RF-AU-11, ADR-0052
// §6), one per account and day; any other opens nothing, and the answer is always the same.
import { describe, expect, it } from "vitest";
import { addSession } from "./eventsFixtures";
import { failTestModules, secret, storedFailures } from "./failuresFixtures";
import { holdOnly } from "./permissionFixtures";
import { postJson } from "./postJson";
import { addPerson } from "./roleFixtures";
import { suspiciousCodes } from "./suspiciousCodes";
import { testApp, type TestApp } from "./testApp";

const base = "/api/failTest";
const refuse = (app: TestApp, status: number, code: string): Promise<Response> =>
  app.request(`${base}/refuse/${String(status)}/${code}`, postJson({}));

describe("a refusal", () => {
  it.each(suspiciousCodes)(
    "RF-AU-11: %s opens one for the account and the day, with its route",
    async (code) => {
      const app = await testApp(failTestModules);
      const status = code === "invalid_body" ? 400 : 403;
      expect((await refuse(app, status, code)).status).toBe(status);
      await refuse(app, status, code);
      expect(await storedFailures(app)).toEqual([
        {
          ...{ type: "suspiciousRequest", user_id: app.userId, occurrences: 2 },
          data: { requests: [{ where: "POST /api/failTest/refuse/:status/:code", code, times: 2 }] },
        },
      ]);
    },
  );

  it("RF-AU-11: what a route's guard and a body's schema refuse; another day or account opens its own", async () => {
    const app = await testApp(failTestModules);
    await app.request(`${base}/body`, postJson({ name: 7 }));
    await holdOnly(app, ["sell.charge"]);
    await app.request("/api/roles/save", postJson({ name: secret }));
    app.setNow("2026-12-16T15:10:00.000Z");
    await addPerson(app, { id: "usuario2" });
    await app.request("/api/reports/reports?month=2026-12", {
      headers: await addSession(app, "computer", "usuario2"),
    });
    app.setNow("2026-12-17T15:00:00.000Z");
    await app.request("/api/roles/roles");
    expect((await storedFailures(app)).map(({ user_id, data }) => [user_id, data.requests])).toEqual([
      [
        app.userId,
        [
          { where: "POST /api/failTest/body", code: "invalid_body", times: 1 },
          { where: "POST /api/roles/save", code: "no_permission", times: 1 },
        ],
      ],
      ["usuario2", [{ where: "GET /api/reports/reports", code: "no_permission", times: 1 }]],
      [app.userId, [{ where: "GET /api/roles/roles", code: "no_permission", times: 1 }]],
    ]);
  });

  it.each([
    ["asking to confirm", 403, "confirm_needed"],
    ["a clash (409)", 409, "role_changed"],
    ["a rule of the business", 400, "comment_required"],
  ])("RF-AU-11: %s opens nothing", async (_, status, code) => {
    const app = await testApp(failTestModules);
    expect((await refuse(app, status, code)).status).toBe(status);
    expect(await storedFailures(app)).toEqual([]);
  });

  it("RF-AU-11 RF-US-29: an action whose permission waits for a confirmation is refused inside as no_permission and asks to confirm: nothing", async () => {
    const app = await testApp(failTestModules);
    const email = await addPerson(app, { id: "usuario2" });
    const response = await app.request("/api/admin/giveRole", postJson({ email, roleId: "admin" }));
    expect([response.status, await response.json()]).toMatchObject([403, { code: "confirm_needed" }]);
    expect(await storedFailures(app)).toEqual([]);
  });

  it("RF-AU-11: without a session there is no account to name: nothing", async () => {
    const app = await testApp(failTestModules);
    expect((await app.request("/api/failTestPublic/enter", postJson({}))).status).toBe(400);
    expect(await storedFailures(app)).toEqual([]);
  });

  it("RF-AN-01: a refusal that cannot be recorded is answered the same", async () => {
    const app = await testApp(failTestModules);
    await app.db.schema.dropTable("anomaly").execute();
    expect((await refuse(app, 403, "no_permission")).status).toBe(403);
  });
});

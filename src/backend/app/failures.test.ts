// What goes wrong reaches Anomalías by itself (CU-03, ADR-0052 §4 and §6): a request answered 500 opens «Error
// inesperado en el servidor» (RF-AN-05, RF-AN-06) and a refusal of what the screens never offer nor send, «Pedido que la
// pantalla no ofrece» (RF-AU-11), without changing the answer nor what the person did in the audit.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { entriesOf } from "./auditLogFixtures";
import { addSession } from "./eventsFixtures";
import { failTestModules, secret, storedFailures } from "./failuresFixtures";
import { holdOnly } from "./permissionFixtures";
import { postJson } from "./postJson";
import { addPerson } from "./roleFixtures";
import { suspiciousCodes } from "./suspiciousCodes";
import { testApp, type TestApp } from "./testApp";

const base = "/api/failTest";
const fail = (app: TestApp, id = "019b2c1e"): Promise<Response> =>
  app.request(`${base}/charge/${id}?token=${secret}`, postJson({ customer: secret }));
const refuse = (app: TestApp, status: number, code: string): Promise<Response> =>
  app.request(`${base}/refuse/${String(status)}/${code}`, postJson({}));

let logged: MockInstance;
beforeEach(() => {
  logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("a request answered 500", () => {
  it("RF-AN-05: opens the error with the declared route and nothing the person sent, nor who they were", async () => {
    const app = await testApp(failTestModules);
    expect((await fail(app)).status).toBe(500);
    const [error, ...others] = await storedFailures(app);
    expect(others).toEqual([]);
    expect(error).toMatchObject({
      ...{ type: "serverError", user_id: null, occurrences: 1 },
      data: {
        where: "POST /api/failTest/charge/:id",
        name: "TypeError",
        message: 'No customer "…" of …, tel. …',
        status: 500,
      },
    });
    const row = JSON.stringify(await app.db.selectFrom("anomaly").selectAll().execute());
    for (const personal of [secret, "019b2c1e", app.userId, "ejemplo.com", "example.com", "4567"])
      expect(row).not.toContain(personal);
    expect(logged).toHaveBeenCalledOnce();
  });

  it("RF-AN-06: the same error counts on the open one; reviewed, the next time opens another", async () => {
    const app = await testApp(failTestModules);
    await fail(app, "one");
    await fail(app, "two");
    expect((await storedFailures(app)).map(({ occurrences }) => occurrences)).toEqual([2]);
    const { id } = await app.db.selectFrom("anomaly").select("id").executeTakeFirstOrThrow();
    const review = postJson({ id, way: "main", comment: "Ya se arregló" });
    expect((await app.request("/api/anomalies/resolve", review)).status).toBe(200);
    app.setNow("2026-12-16T15:10:00.000Z");
    await fail(app, "three");
    expect((await storedFailures(app)).map(({ occurrences }) => occurrences)).toEqual([2, 1]);
  });

  it("RF-AN-05 ADR-0052 §4: it is written after what the request did was undone, and is no change of the person in the audit", async () => {
    const app = await testApp(failTestModules);
    expect((await app.request(`${base}/undone`, postJson({}))).status).toBe(500);
    expect(await app.db.selectFrom("user_role").select("role_id").execute()).not.toEqual([]);
    expect(await storedFailures(app)).toMatchObject([{ data: { message: "disk full" } }]);
    expect(await entriesOf(app.db)).toMatchObject([{ outcome: "rejected", changes: [] }]);
  });

  it("RF-AN-01 ADR-0052 §4: with the database broken only the service's log remains, once, and the answer is the same", async () => {
    const app = await testApp(failTestModules);
    await app.db.schema.dropTable("anomaly").execute();
    expect((await fail(app)).status).toBe(500);
    expect(logged).toHaveBeenCalledOnce();
    logged.mockClear();
    const broken = await testApp();
    await broken.db.destroy();
    const response = await broken.request("/api/sell/sell");
    expect([response.status, await response.json()]).toEqual([
      500,
      { code: "server_failure", message: "The server could not answer." },
    ]);
    expect(logged).toHaveBeenCalledOnce();
  });

  it("RF-AN-05 RF-CF-17: a flood is written up to its limit an hour, and every one is answered", async () => {
    const app = await testApp(failTestModules);
    app.setNow("2026-12-16T18:00:00.000Z");
    const limit = securityLimits.anomalyRecordsPerHour;
    const answers = await Promise.all(Array.from({ length: limit + 5 }, () => fail(app)));
    expect(new Set(answers.map(({ status }) => status))).toEqual(new Set([500]));
    expect((await storedFailures(app)).map(({ occurrences }) => occurrences)).toEqual([limit]);
  });
});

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

// A refusal of what the screens never offer nor send opens «Pedido que la pantalla no ofrece» (CU-03, RF-AU-11, ADR-0052
// §6), one per account and day; any other opens nothing, and the answer is always the same.
import { describe, expect, it, vi } from "vitest";
import { maxRequests } from "@modules/anomalies/server/recordRefusal";
import { addSession } from "./eventsFixtures";
import { failTestModules, secret, storedFailures } from "./failuresFixtures";
import { confirmedNow } from "./confirmFixtures";
import { featureModules } from "./featureModules";
import { featureRoutes } from "./featureRoutes";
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
      const status = code.includes("permission") || code === "own_super_admin" ? 403 : 400;
      expect((await refuse(app, status, code)).status).toBe(status);
      await refuse(app, status, code);
      expect(await storedFailures(app)).toEqual([
        {
          ...{ type: "suspiciousRequest", user_id: app.userId, occurrences: 2 },
          data: {
            requests: [{ where: "POST /api/failTest/refuse/:status/:code", code, times: 2 }],
            ...{ others: 0, isCapped: false },
          },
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
          { where: "POST /api/roles/save", code: "no_permission", times: 1 },
          { where: "POST /api/failTest/body", code: "invalid_body", times: 1 },
        ],
      ],
      ["usuario2", [{ where: "GET /api/reports/reports", code: "no_permission", times: 1 }]],
      [app.userId, [{ where: "GET /api/roles/roles", code: "no_permission", times: 1 }]],
    ]);
  });

  it.each([
    ["asking to confirm", 403, "confirm_needed"],
    ["a value out of its bounds, typed by a person (S5 SRV-1)", 400, "invalid_value"],
    ["a file too big (S5 SRV-11)", 413, "body_too_large"],
    ["a key used with other data (S5 SRV-11)", 422, "idempotency_key_reused"],
    ["an address that is gone (S5 SRV-11)", 404, "anomaly_not_found"],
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

  it.each([
    ["a comment too long", "/api/anomalies/resolve", { id: "x", way: "main", comment: "Hablé. ".repeat(80) }],
    ["a category too long", "/api/admin/addCategory", { name: "Alquiler ".repeat(8), position: 0 }],
    ["the code of a leaflet", "/api/catalog/scan", { code: `https://ejemplo.com/${"x".repeat(60)}` }],
    ["an amount too big", "/api/customers/charge", { customerId: "c", amount: 1e12, method: "cash" }],
    ["a time mistyped", "/api/sales/open", { day: "2026-12-16", time: "25:99", change: 0 }],
    ["a key pasted with an accent", "/api/secrets/save", { secret: "githubIssuesToken", value: "clavé" }],
    ["an email mistyped", "/api/admin/addUser", { email: "ana@" }],
  ])("S5 SRV-1: %s is refused as a value and accuses nobody", async (_, path, body) => {
    const app = await testApp();
    await confirmedNow(app);
    const response = await app.request(path, postJson(body));
    expect([response.status, await response.json()]).toMatchObject([400, { code: "invalid_value" }]);
    expect(await storedFailures(app)).toEqual([]);
  });

  it("S5 SRV-2: the list has room for every action a permission may refuse", () => {
    const actions = featureRoutes(featureModules.routes).filter(({ method }) => method !== "GET");
    expect(actions.length).toBeLessThan(maxRequests);
  });

  it("S5 SRV-3: a page or an image another site opened is not the person's: only a line in the log, once", async () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const app = await testApp();
    await holdOnly(app, []);
    const from = (site: string, mode: string) => ({
      headers: { "Sec-Fetch-Site": site, "Sec-Fetch-Mode": mode },
    });
    for (const headers of [
      from("cross-site", "navigate"),
      from("cross-site", "no-cors"),
      from("none", "navigate"),
    ])
      expect((await app.request("/api/roles/roles", headers)).status).toBe(403);
    expect(await storedFailures(app)).toEqual([]);
    expect(warned.mock.calls).toEqual([
      [expect.stringMatching(/another site.*GET \/api\/roles\/roles \(no_permission\)/)],
    ]);
    warned.mockRestore();
    await app.request("/api/roles/roles", from("same-origin", "cors"));
    // An action cannot arrive so: whoever writes that header by hand still leaves its trace.
    await app.request("/api/roles/save", { ...postJson({}, from("cross-site", "navigate").headers) });
    expect((await storedFailures(app)).map(({ data }) => data.requests)).toMatchObject([
      [{ where: "POST /api/roles/save" }, { where: "GET /api/roles/roles" }],
    ]);
  });

  it("RF-AN-01: a refusal that cannot be recorded is answered the same", async () => {
    const app = await testApp(failTestModules);
    await app.db.schema.dropTable("anomaly").execute();
    expect((await refuse(app, 403, "no_permission")).status).toBe(403);
  });
});

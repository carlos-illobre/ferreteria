// What goes wrong reaches Anomalías by itself (CU-03, ADR-0052 §4 and §6): a request answered 500 opens «Error
// inesperado en el servidor» (RF-AN-05, RF-AN-06), without changing the answer nor what the person did in the audit. A
// refusal of what the screens never offer nor send: refusals.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { entriesOf } from "./auditLogFixtures";
import { failTestModules, secret, storedFailures } from "./failuresFixtures";
import { postJson } from "./postJson";
import { recordFailure } from "./recordFailure";
import { testApp, type TestApp } from "./testApp";

const base = "/api/failTest";
const fail = (app: TestApp, id = "019b2c1e"): Promise<Response> =>
  app.request(`${base}/charge/${id}?token=${secret}`, postJson({ customer: secret }));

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

  it("S5 SRV-9 SRV-6: with the database locked or without disk it waits, one of each work, until an action could write", async () => {
    const app = await testApp(failTestModules);
    const run = { db: app.db, clock: () => new Date("2026-12-16T15:00:00.000Z") };
    const stuck = (code: string) => Object.assign(new Error("stuck"), { code });
    for (const code of ["SQLITE_BUSY", "SQLITE_BUSY_SNAPSHOT", "SQLITE_FULL", "SQLITE_IOERR_WRITE"])
      await recordFailure(run, { where: "copias de seguridad", error: stuck(code) });
    await recordFailure(run, { where: "canal de eventos", error: stuck("SQLITE_LOCKED") });
    app.setNow("2026-12-16T15:20:00.000Z");
    await app.request("/api/settings/preferences");
    await app.request(`${base}/body`, postJson({ name: 7 }));
    expect((await storedFailures(app)).filter(({ type }) => type === "serverError")).toEqual([]);
    expect((await app.request(`${base}/body`, postJson({ name: "Ana" }))).status).toBe(200);
    const told = await app.db
      .selectFrom("anomaly")
      .select(["subject", "created_at"])
      .where("type", "=", "serverError")
      .orderBy("subject")
      .execute();
    const at = "2026-12-16T15:00:00.000Z";
    expect(told).toEqual([
      { subject: "canal de eventos", created_at: at },
      { subject: "copias de seguridad", created_at: at },
    ]);
  });

  it("RF-AN-05: any other failure is written at once, also one that is not an error", async () => {
    const app = await testApp(failTestModules);
    const run = { db: app.db, clock: () => new Date("2026-12-16T15:00:00.000Z") };
    for (const error of [Object.assign(new Error("other"), { code: "SQLITE_CONSTRAINT" }), null])
      await recordFailure(run, { where: "POST /api/x", error });
    expect(await storedFailures(app)).toHaveLength(2);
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

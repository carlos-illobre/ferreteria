// How long the activity is kept, from Administración (RF-AU-15, RF-AU-16, RF-US-29; ADR-0050 §7): only with
// «Actividad» and confirmed; within the security file's range; lowering waits a week and is noticed to everyone with
// the permission; raising applies at once; the change itself is recorded.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import type { TestApp } from "@backend/app/testApp";
import type { AuditKeeping } from "@shared/audit/keepingTypes";
import { activityApp } from "./activityFixtures";

const keepingOf = async (app: TestApp): Promise<AuditKeeping> =>
  (await app.request("/api/audit/keeping")).json() as Promise<AuditKeeping>;

// What the card shows, as the change starts from it (S4 UI-6, UI-7).
const seenOf = async (app: TestApp): Promise<{ years: number; checkDays: number }> => {
  const response = await app.request("/api/audit/keeping");
  if (!response.ok) return { years: 10, checkDays: 7 };
  const { years, checkDays } = (await response.json()) as AuditKeeping;
  return { years: years.value, checkDays: checkDays.value };
};

const save = async (app: TestApp, change: object): Promise<Response> =>
  app.request("/api/audit/keeping", postJson({ ...change, seen: await seenOf(app) }));

const confirmedApp = async (): Promise<TestApp> => {
  const app = await activityApp();
  await confirmedNow(app);
  return app;
};

const noticesFor = (app: TestApp, permission: string, now = "2026-12-16T15:01:00.000Z") =>
  noticesOf(app.db, { permissions: new Set([permission]), now: new Date(now), places: ["users"] });

describe("how long the activity is kept (/api/audit/keeping)", () => {
  it("RF-AU-16: 10 years and every 7 days unless changed, each with its range from the security file", async () => {
    expect(await keepingOf(await activityApp())).toEqual({
      inForce: 10,
      years: { value: 10, initial: 10, min: 2, max: 10 },
      checkDays: { value: 7, initial: 7, min: 1, max: 30 },
    });
  });

  it("RF-AU-16: only with «Actividad» (403), and saving asks to confirm who acts first", async () => {
    const app = await activityApp();
    expect((await save(app, { years: 3 })).status).toBe(403);
    expect(await (await save(app, { years: 3 })).json()).toMatchObject({ code: "confirm_needed" });
    await holdOnly(app, ["params.edit"]);
    await confirmedNow(app);
    expect((await app.request("/api/audit/keeping")).status).toBe(403);
    expect(await (await save(app, { years: 3 })).json()).toMatchObject({ code: "no_permission" });
    expect((await keepingOf(await activityApp())).years.value).toBe(10);
  });

  it.each([{ years: 1 }, { years: 11 }, { checkDays: 0 }, { checkDays: 31 }, { years: 2.5 }])(
    "RF-AU-16: out of range or not whole (%j) is refused and nothing changes",
    async (change) => {
      const app = await confirmedApp();
      expect((await save(app, change)).status).toBe(400);
      expect((await keepingOf(app)).years.value).toBe(10);
    },
  );

  it("RF-AU-15: lowering to 3 years waits 7 days, says from when, and tells everyone with «Actividad»", async () => {
    const app = await confirmedApp();
    const saved = (await (await save(app, { years: 3, checkDays: 14 })).json()) as AuditKeeping;
    expect(saved).toEqual({
      inForce: 10,
      years: { value: 3, initial: 10, min: 2, max: 10 },
      checkDays: { value: 14, initial: 7, min: 1, max: 30 },
      lowering: { years: 3, from: "23 de diciembre" },
    });
    expect((await noticesFor(app, "audit.manage")).map(({ text }) => text)).toEqual([
      "Se cambió cuánto se guarda la actividad: de 10 a 3 años, rige desde el 23 de diciembre.",
    ]);
    expect(await noticesFor(app, "params.edit")).toEqual([]);
    app.setNow("2026-12-23T15:00:00.000Z");
    expect(await keepingOf(app)).not.toHaveProperty("lowering");
  });

  it("RF-AU-15 S4 UI-8: back to the years in force, it applies at once and drops the lowering that waited, with its notice", async () => {
    const app = await confirmedApp();
    await save(app, { years: 3 });
    await save(app, { years: 10 });
    expect(await keepingOf(app)).toMatchObject({ years: { value: 10 } });
    expect(await keepingOf(app)).not.toHaveProperty("lowering");
    await save(app, { years: 10 });
    expect(await noticesFor(app, "audit.manage")).toEqual([]);
  });

  it("RF-AU-15: once 3 years rule, raising to 5 applies at once; lowering again from 3 still waits", async () => {
    const app = await confirmedApp();
    await save(app, { years: 3 });
    app.setNow("2026-12-23T15:00:00.000Z");
    await app.db
      .updateTable("session")
      .set({ expires_at: "2026-12-30T15:00:00.000Z", unlocked_until: "2026-12-30T15:00:00.000Z" })
      .execute();
    await confirmedNow(app, "2026-12-23T15:05:00.000Z");
    await save(app, { years: 5 });
    expect(await keepingOf(app)).not.toHaveProperty("lowering");
    await save(app, { years: 2 });
    expect((await keepingOf(app)).lowering).toEqual({ years: 2, from: "30 de diciembre" });
  });

  it("RF-AU-16: only the days of the check, at once and without a notice", async () => {
    const app = await confirmedApp();
    expect(await (await save(app, { checkDays: 3 })).json()).toMatchObject({
      years: { value: 10 },
      checkDays: { value: 3 },
    });
    expect(await noticesFor(app, "audit.manage")).toEqual([]);
  });

  it("S4 UI-6 UI-7: a change from numbers someone changed since is refused (409) and changes nothing", async () => {
    const app = await confirmedApp();
    await save(app, { years: 3 });
    const old = await app.request(
      "/api/audit/keeping",
      postJson({ years: 4, seen: { years: 10, checkDays: 7 } }),
    );
    expect([old.status, ((await old.json()) as { code: string }).code]).toEqual([409, "keeping_changed"]);
    expect(await keepingOf(app)).toMatchObject({ inForce: 10, years: { value: 3 } });
  });

  it("S4 UI-8: undoing a lowering, or lowering again, leaves only the notice of what waits", async () => {
    const app = await confirmedApp();
    await save(app, { years: 3 });
    await save(app, { years: 5 });
    expect((await noticesFor(app, "audit.manage")).map(({ text }) => text)).toEqual([
      "Se cambió cuánto se guarda la actividad: de 10 a 5 años, rige desde el 23 de diciembre.",
    ]);
    await save(app, { years: 10 });
    expect(await noticesFor(app, "audit.manage")).toEqual([]);
  });

  it("RF-AU-05: the change is recorded, with the parameters before and after", async () => {
    const app = await confirmedApp();
    await save(app, { years: 5 });
    const entry = (await shownEntries(app.db)).at(-1);
    expect(entry).toMatchObject({
      type: "audit.keepingSaved",
      text: "Cambió cuánto se guarda la actividad",
      changes: [
        { table: "param", key: { id: "audit.years" }, kind: "insert", fields: { value_e4: [null, 50_000] } },
        {
          table: "param",
          key: { id: "audit.yearsBefore" },
          kind: "insert",
          fields: { value_e4: [null, 100_000] },
        },
      ],
    });
  });

  it("S4 SRV-6: numbers written outside the range count as the initial ones", async () => {
    const app = await activityApp();
    const at = "2026-12-01T00:00:00.000Z";
    await app.db
      .insertInto("param")
      .values([
        { id: "audit.years", value_e4: 0, updated_at: at },
        { id: "audit.chainCheckDays", value_e4: 10_000_000, updated_at: at },
      ])
      .execute();
    expect(await keepingOf(app)).toMatchObject({
      inForce: 10,
      years: { value: 10 },
      checkDays: { value: 7 },
    });
  });
});

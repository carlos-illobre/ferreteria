// S4 UI-6 to UI-8, SRV-6 (RF-AU-15, RF-AU-16, ADR-0050 §7): a change made from numbers someone changed since is
// refused; only the notice of what waits stays; numbers written outside the range count as the initial ones.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { activityApp } from "./activityFixtures";
import { confirmedApp, keepingOf, noticesFor, save } from "./keepingFixtures";

describe("how long the activity is kept, against what changed meanwhile", () => {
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

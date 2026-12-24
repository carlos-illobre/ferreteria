// Actividad against the real server (CU-21, RF-AU-18, RF-AU-13, RF-AU-03; ADR-0050 §6 and §9): only with «Actividad»;
// looking leaves no activity; «Revisar el registro» and its two answers.
import { describe, expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { activityApp, checkOf, entryOf, pageOf } from "./activityFixtures";

const sale = (id: string, extra = {}) => ({
  id,
  targets: [{ kind: "sale", id: `s-${id}`, name: `venta ${id}` }],
  ...extra,
});

describe("GET /api/audit/* without «Actividad»", () => {
  it.each(["/api/audit/entries", "/api/audit/entry/a1", "/api/audit/check"])(
    "RF-AU-18: %s answers 403 to whoever lacks it, also to an Administrador's other permissions",
    async (path) => {
      const app = await activityApp([sale("a1")]);
      await holdOnly(app, ["roles.manage", "users.manage", "params.edit"]);
      const response = await app.request(path);
      expect(response.status).toBe(403);
      expect(JSON.stringify(await response.json())).not.toContain("venta a1");
    },
  );
});

describe("looking leaves no activity", () => {
  it("RF-AU-19: an entry that does not exist answers 404", async () => {
    expect((await (await activityApp()).request("/api/audit/entry/none")).status).toBe(404);
  });

  it("RF-AU-03: looking at the activity, filtering it, opening an entry and checking it leave no activity", async () => {
    const app = await activityApp([sale("f1")]);
    await pageOf(app, "?choices=1&outcome=done");
    await entryOf(app, "f1");
    await checkOf(app);
    expect(await app.db.selectFrom("audit_entry").select("id").execute()).toEqual([{ id: "f1" }]);
  });
});

describe("«Revisar el registro» (GET /api/audit/check)", () => {
  it("RF-AU-13: whole, with how many and since which day", async () => {
    const app = await activityApp([sale("g1", { at: "2026-01-03T12:00:00.000Z" }), sale("g2")]);
    expect(await checkOf(app)).toEqual({ isWhole: true, checked: 2, since: "3 de enero" });
  });

  it("RF-AU-13: changed outside the app, it says from which entry it stops matching", async () => {
    const app = await activityApp([sale("h1", { at: "2026-03-05T13:02:00.000Z" }), sale("h2")]);
    await app.db.updateTable("audit_entry").set({ outcome: "rejected" }).where("id", "=", "h1").execute();
    expect(await checkOf(app)).toEqual({ isWhole: false, brokenAt: "la entrada del 5 de marzo a las 10:02" });
  });

  it("RF-AU-13: the last entries deleted outside the app", async () => {
    const app = await activityApp([sale("i1"), sale("i2")]);
    await app.db.deleteFrom("audit_target").where("entry_id", "=", "i2").execute();
    await app.db.deleteFrom("audit_entry").where("id", "=", "i2").execute();
    expect(await checkOf(app)).toEqual({
      isWhole: false,
      brokenAt: "el final del registro, donde faltan entradas,",
    });
  });

  it("RF-AU-13: with nothing yet, whole since today", async () => {
    expect(await checkOf(await activityApp())).toEqual({
      isWhole: true,
      checked: 0,
      since: "16 de diciembre",
    });
  });
});

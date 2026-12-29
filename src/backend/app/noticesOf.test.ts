// Avisos por permiso (ADR-0047 §9, RF-US-21): Ferrebress's side of the notices module (ADR-0056 §7): the owner's roles
// notice reaches only the SuperAdministrador, with its date as a person reads it, and only at its place; it shows
// for noticeDays of securityLimits (RF-CF-17), not a setting of param. What is generic (order, kinds, parameters, the
// filter by place) the module tests.
import { describe, expect, it } from "vitest";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { securityLimits } from "@shared/security/securityLimits";
import { noticesOf } from "./noticesOf";
import { openNotice } from "./openNotice";
import { testApp } from "./testApp";

const now = new Date("2026-12-16T15:00:00.000Z");
const superAdmin = new Set(["fixed.giveSuperAdmin"]);
const daysAgo = (days: number): Date => new Date(now.getTime() - days * 86_400_000);

const ownerRoles = (db: Kysely<Database>, at: Date, roles = "SuperAdministrador") =>
  openNotice(db, { kind: "ownerRoles", params: { roles, hasSignedIn: true }, now: at });

const texts = async (db: Kysely<Database>, permissions = superAdmin): Promise<string[]> =>
  (await noticesOf(db, { permissions, now, places: ["users"] })).map(({ text }) => text);

describe("noticesOf", () => {
  it("RF-US-21: the SuperAdministrador sees it, with where and when; anyone else, nothing", async () => {
    const { db } = await testApp();
    await ownerRoles(db, new Date("2026-12-16T12:12:00.000Z"));
    expect(await noticesOf(db, { permissions: superAdmin, now, places: ["users"] })).toEqual([
      {
        id: expect.any(String),
        place: "users",
        text: "Al arrancar, el sistema le dio SuperAdministrador a la cuenta que se eligió al instalar Ferrebress. Si no lo esperabas, revisá esta lista.",
        when: "Hoy, 09:12",
      },
    ]);
    expect(await texts(db, new Set(["users.manage", "users.roles", "roles.manage", "params.edit"]))).toEqual(
      [],
    );
  });

  it("ADR-0047 §9: a notice of «Quién puede entrar» does not show at another place of a screen", async () => {
    const { db } = await testApp();
    await ownerRoles(db, daysAgo(1));
    expect(await noticesOf(db, { permissions: superAdmin, now, places: ["backups", "secrets"] })).toEqual([]);
  });

  it("ADR-0047 §9, RF-CF-17: it shows until it is securityLimits.noticeDays old", async () => {
    const { db } = await testApp();
    await ownerRoles(db, daysAgo(securityLimits.noticeDays + 1), "A");
    await ownerRoles(db, daysAgo(securityLimits.noticeDays - 0.1), "B");
    await ownerRoles(db, daysAgo(1), "C");
    expect((await texts(db)).map((text) => text.split(" ")[6])).toEqual(["C", "B"]);
  });

  it("RF-CF-17: a noticeDays row left in param changes nothing", async () => {
    const { db } = await testApp();
    await db
      .insertInto("param")
      .values({ id: "noticeDays", value_e4: 365 * 10_000, updated_at: now.toISOString() })
      .execute();
    await ownerRoles(db, daysAgo(securityLimits.noticeDays + 1), "A");
    await ownerRoles(db, daysAgo(1), "C");
    expect((await texts(db)).map((text) => text.split(" ")[6])).toEqual(["C"]);
  });
});

// Avisos por permiso (ADR-0047 §9, RF-US-21): a notice reaches only whoever holds its kind's permission, shows until
// it is noticeDays old (7 unless changed, within its bounds), newest first, and a row that cannot be read is skipped.
import { describe, expect, it } from "vitest";
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { noticesOf } from "./noticesOf";
import { openNotice } from "./openNotice";
import { testApp } from "./testApp";

const now = new Date("2026-12-16T15:00:00.000Z");
const superAdmin = new Set(["fixed.giveSuperAdmin"]);
const daysAgo = (days: number): Date => new Date(now.getTime() - days * 86_400_000);

const ownerRoles = (db: Kysely<Database>, at: Date, roles = "SuperAdministrador") =>
  openNotice(db, { kind: "ownerRoles", params: { roles, hasSignedIn: true }, now: at });

const texts = async (db: Kysely<Database>, permissions = superAdmin): Promise<string[]> =>
  (await noticesOf(db, { permissions, now })).map(({ text }) => text);

const setDays = (db: Kysely<Database>, days: number) =>
  db
    .insertInto("param")
    .values({ id: "noticeDays", value_e4: days * 10_000, updated_at: now.toISOString() })
    .execute();

describe("noticesOf", () => {
  it("RF-US-21: the SuperAdministrador sees it, with where and when; anyone else, nothing", async () => {
    const { db } = await testApp();
    await ownerRoles(db, new Date("2026-12-16T12:12:00.000Z"));
    expect(await noticesOf(db, { permissions: superAdmin, now })).toEqual([
      {
        id: expect.any(String),
        place: "users",
        text: "Al arrancar, el sistema le dio SuperAdministrador a la cuenta del dueño. Si no lo esperabas, revisá esta lista.",
        when: "Hoy, 09:12",
      },
    ]);
    expect(await texts(db, new Set(["users.manage", "users.roles", "roles.manage", "params.edit"]))).toEqual(
      [],
    );
  });

  it("ADR-0047 §9: it shows until it is 7 days old, newest first", async () => {
    const { db } = await testApp();
    await ownerRoles(db, daysAgo(8), "A");
    await ownerRoles(db, daysAgo(6.9), "B");
    await ownerRoles(db, daysAgo(1), "C");
    expect((await texts(db)).map((text) => text.split(" ")[6])).toEqual(["C", "B"]);
  });

  it.each([
    [2, ["C"]],
    [0, ["C"]],
    [365, ["C", "B", "A"]],
  ])("ADR-0047 §9: with noticeDays at %i (bounds 1 to 60) it shows %j", async (days, shown) => {
    const { db } = await testApp();
    await setDays(db, days);
    await ownerRoles(db, daysAgo(59), "A");
    await ownerRoles(db, daysAgo(6), "B");
    await ownerRoles(db, daysAgo(0.5), "C");
    expect((await texts(db)).map((text) => text.split(" ")[6])).toEqual(shown);
  });

  it("ADR-0047 §9: a kind this server does not know, or parameters out of shape, are skipped", async () => {
    const { db } = await testApp();
    const row = { created_at: daysAgo(1).toISOString() };
    await db
      .insertInto("permission_notice")
      .values({ ...row, id: "a", kind: "gone", params: "{}" })
      .execute();
    await db
      .insertInto("permission_notice")
      .values({ ...row, id: "b", kind: "ownerRoles", params: "{}" })
      .execute();
    expect(await texts(db)).toEqual([]);
  });
});

// Giving and taking the roles of a person (CU-19 RF-US-18, RF-US-20, RF-US-24, RF-US-26, RF-US-27; ADR-0047 §2):
// one role per request, each case with its permission; nobody takes their own SuperAdministrador; the person is
// told and the answer is their roles.
import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { addPerson, toldUsers } from "@backend/app/roleFixtures";
import { securityLimits } from "@shared/security/securityLimits";

const { counter, business } = commonIds.roles;
// The test's own requests, giving or taking roleId of the person with that email.
const change =
  (app: TestApp) =>
  (path: "giveRole" | "takeRole", email: string, roleId: string): Promise<Response> =>
    app.request(`/api/admin/${path}`, postJson({ email, roleId }));
const refusal = async (response: Response): Promise<unknown> => [response.status, await response.json()];
// What the seed's roles grant: whoever gives them must hold it all (SRV-2, ADR-0047 §2).
const grantsOf = async (app: TestApp, roleIds: string[]): Promise<string[]> => [
  ...new Set(
    (
      await app.db
        .selectFrom("role_permission")
        .select("permission")
        .where("role_id", "in", roleIds)
        .execute()
    ).map(({ permission }) => permission),
  ),
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the roles of a person", () => {
  it("RF-US-18, RF-US-24: «Dar roles» gives and takes a common role; the person is told", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other" });
    await holdOnly(app, ["users.roles", ...(await grantsOf(app, [counter, business]))]);
    const told = toldUsers();
    expect(await (await change(app)("giveRole", email, counter)).json()).toEqual({ roles: [counter] });
    expect(await (await change(app)("giveRole", email, business)).json()).toEqual({
      roles: [business, counter].sort(),
    });
    expect(await (await change(app)("takeRole", email, counter)).json()).toEqual({ roles: [business] });
    expect(told()).toEqual(["other", "other", "other"]);
  });

  it("RF-US-27: giving a role the person has, or taking one they lack, changes nothing and tells nobody", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other", roles: [counter] });
    const told = toldUsers();
    expect(await (await change(app)("giveRole", email, counter)).json()).toEqual({ roles: [counter] });
    expect(await (await change(app)("takeRole", email, business)).json()).toEqual({ roles: [counter] });
    expect(told()).toEqual([]);
  });

  it.each([
    ["Administrador without «Dar o quitar Administrador»", "admin", "fixed.giveAdmin"],
    ["SuperAdministrador without its permission", "superAdmin", "fixed.giveSuperAdmin"],
  ])("RF-US-18, RF-US-20: %s: 403", async (_, roleId, permission) => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other" });
    await holdOnly(app, ["users.roles"]);
    expect(await refusal(await change(app)("giveRole", email, roleId))).toEqual([
      403,
      expect.objectContaining({ code: "no_permission", permission }),
    ]);
  });

  it("RF-US-29: giving Administrador asks to confirm who acts first; then it is given", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other" });
    expect(await refusal(await change(app)("giveRole", email, "admin"))).toEqual([
      403,
      expect.objectContaining({ code: "confirm_needed", permission: "fixed.giveAdmin" }),
    ]);
    await confirmedNow(app);
    expect(await (await change(app)("giveRole", email, "admin")).json()).toEqual({ roles: ["admin"] });
  });

  it("RF-US-18: the common roles of another Administrador need «Roles de un Administrador»: 403", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other", roles: ["admin"] });
    await holdOnly(app, ["users.roles"]);
    expect(await refusal(await change(app)("giveRole", email, counter))).toEqual([
      403,
      expect.objectContaining({ permission: "fixed.rolesOfAdmin" }),
    ]);
  });

  it("RF-US-18: one's own common roles need «Darse roles», and with it alone they change", async () => {
    const app = await testApp();
    const sells = await grantsOf(app, [counter]);
    await holdOnly(app, ["users.roles", ...sells]);
    expect((await change(app)("giveRole", "user@example.com", counter)).status).toBe(403);
    await holdOnly(app, ["users.rolesSelf", ...sells]);
    const answer = await (await change(app)("giveRole", "user@example.com", counter)).json();
    expect(answer).toEqual({ roles: expect.arrayContaining([counter]) });
  });

  it("RF-US-20: nobody takes their own SuperAdministrador: 403", async () => {
    const response = await change(await testApp())("takeRole", "user@example.com", "superAdmin");
    expect(await refusal(response)).toEqual([403, expect.objectContaining({ code: "own_super_admin" })]);
  });

  it("RF-US-26, RF-CF-17: a person holds at most securityLimits.rolesPerPerson roles: 409", async () => {
    const app = await testApp();
    const rows = Array.from({ length: securityLimits.rolesPerPerson }, (_, index) => ({
      id: `r${index}`,
      name: `R${index}`,
    }));
    const created_at = "2026-12-16T15:00:00.000Z";
    await app.db
      .insertInto("role")
      .values(
        rows.map((row) => ({
          ...row,
          name_key: row.name.toLowerCase(),
          description: "",
          version: 1,
          created_at,
        })),
      )
      .execute();
    const email = await addPerson(app, { id: "other", roles: rows.map(({ id }) => id) });
    expect(await refusal(await change(app)("giveRole", email, counter))).toEqual([
      409,
      expect.objectContaining({ code: "too_many_user_roles" }),
    ]);
  });

  it("RF-US-01: someone who may not sign in has no roles to change: 404", async () => {
    const response = await change(await testApp())("giveRole", "nadie@ejemplo.com", counter);
    expect(await refusal(response)).toEqual([404, expect.objectContaining({ code: "user_not_found" })]);
  });

  it("SRV-2 ADR-0047 §2: «Darse roles» alone gives oneself no role with more than one has: 403", async () => {
    const app = await testApp();
    await holdOnly(app, ["users.rolesSelf"]);
    expect(await refusal(await change(app)("giveRole", "user@example.com", business))).toEqual([
      403,
      expect.objectContaining({ code: "not_own_permission" }),
    ]);
    expect((await app.request("/api/reports/reports")).status).toBe(403);
  });

  it("SRV-2 ADR-0047 §2: «Dar roles» gives nobody a role with more than one has; taking it away is not limited", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other", roles: [business] });
    await holdOnly(app, ["users.roles"]);
    expect((await change(app)("giveRole", email, counter)).status).toBe(403);
    expect(await (await change(app)("takeRole", email, business)).json()).toEqual({ roles: [] });
  });
});

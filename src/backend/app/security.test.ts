// The security test (ADR-0046, ADR-0043 §4–5, ADR-0047 §3): it walks every route of every <feature>/routes.ts, so
// a new route is covered without writing anything: it starts with an allow guard, someone without roles gets 403
// on every route that asks for a permission, and only what anyone signed in may do skips one (RF-US-22); an action
// with a permission marked confirm answers 403 confirm_needed until the session confirmed who acts (RF-US-29); 401
// without session, 403 from another site, 413 with too much body.
import { describe, expect, it } from "vitest";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { securityLimits } from "@shared/security/securityLimits";
import { allow, guardIds, isAllowGuard } from "./access";
import { confirmedNow } from "./confirmFixtures";
import { featureModules } from "./featureModules";
import { featureRoutes, type FeatureRoute } from "./featureRoutes";
import { isRead } from "@modules/request-guard/server/isRead";
import { holdOnly } from "./permissionFixtures";
import { testApp } from "./testApp";

// A parameter that asks for a shape gets one that has it: written as the route declares it, no route answers. A new shape needs its
// example here, or the test fails (404).
const examples: Readonly<Record<string, string>> = {
  ":month{\\d{4}-(?:0[1-9]|1[0-2])}": "2026-11",
};
const addressOf = (path: string): string =>
  path
    .split("/")
    .map((part) => examples[part] ?? part)
    .join("/");
const routes = featureRoutes(featureModules.routes).map((route) => ({
  ...route,
  path: addressOf(route.path),
}));
const actions = routes.filter((route) => !isRead(route.method));
const guarded = routes.filter((route) => route.first !== allow.signedIn);
// They only take power away: ending the QR that links a phone (ADR-0063 §1) must not wait for a fingerprint (ADR-0047 §8).
const withoutConfirming = ["POST /api/payslips/phone/close"];
const name = ({ method, path }: FeatureRoute): string => `${method} ${path}`;
// The actions whose guard lets in a permission that asks to confirm (ADR-0047 §8).
const asking = actions.filter((route) =>
  (guardIds(route.first) ?? []).some((id) => permissionCatalog.confirm.has(id)),
);
// The ones whose guard also lets in a common permission: the operation asks to confirm only for the case that needs it, and
// its own test proves it (named here). A new one fails until it is added with its test.
const byCase: Readonly<Record<string, string>> = {
  "POST /api/admin/giveRole": "admin/changeUserRole.test.ts",
  "POST /api/admin/takeRole": "admin/changeUserRole.test.ts",
  "POST /api/admin/removeUser": "admin/removeAccountRoles.test.ts",
  "POST /api/roles/save": "roles/fixedRoleEdits.test.ts",
  "POST /api/anomalies/resolve": "anomalies/reviewPermissions.test.ts",
  "POST /api/anomalies/askParser": "anomalies/reviewPermissions.test.ts",
};
const isByCase = (route: FeatureRoute): boolean =>
  (guardIds(route.first) ?? []).some((id) => !permissionCatalog.confirm.has(id));
const confirming = asking.filter((route) => !withoutConfirming.includes(name(route)) && !isByCase(route));
const each = (list: FeatureRoute[]): (readonly [string, FeatureRoute])[] =>
  list.map((route) => [name(route), route] as const);

// RF-US-22, permisos.md «Sin permiso»: signing out, the fingerprint, «Cancelar» on the request to confirm, the phone
// as the computer's reader or camera, Configuración, the header's report button and the reports one sent, a screen's own error (RF-AN-07) and who can give a missing permission
// (RF-US-28); what a device kept without internet: each operation asks for its own when it is recorded (RF-SC-04).
const forAnyone = [
  "GET /api/login/account",
  "POST /api/login/fingerprint/new",
  "POST /api/login/fingerprint/save",
  "POST /api/login/signOut",
  "POST /api/login/confirm/options",
  "POST /api/login/confirm/fingerprint",
  "POST /api/login/confirm/code",
  "POST /api/login/connect/code",
  "POST /api/login/confirm/cancelled",
  "GET /api/settings/preferences",
  "GET /api/settings/shortcuts",
  "POST /api/settings/preferences",
  "POST /api/settings/offline",
  "POST /api/settings/chargeAsk",
  "POST /api/settings/shortcuts",
  "POST /api/feedback/shot",
  "POST /api/feedback/send",
  // RF-EM-07: each asks whose the report is (feedback/whoSees.test.ts).
  "GET /api/feedback/feedback",
  "POST /api/feedback/seen",
  "POST /api/feedback/edit",
  "POST /api/feedback/comment",
  "POST /api/feedback/editComment",
  "POST /api/feedback/deleteComment",
  "POST /api/catalog/scan",
  "POST /api/catalog/phoneScan",
  "GET /api/roles/grant",
  "POST /api/anomalies/screenError",
  "GET /api/offline/key",
  "POST /api/offline/send",
  "POST /api/offline/close",
];

describe("security of every route", () => {
  it.each(each(routes))("ADR-0047 §3: %s starts with an allow guard", (_, { first }) => {
    expect(isAllowGuard(first)).toBe(true);
  });

  it("RF-US-22: only what anyone who signs in may do needs no permission", () => {
    const open = routes.filter((route) => route.first === allow.signedIn).map(name);
    expect(open.sort()).toEqual([...forAnyone].sort());
  });

  it.each(each(guarded))(
    "RF-US-19: %s without roles answers 403 no_permission",
    async (_, { method, path }) => {
      const test = await testApp();
      await holdOnly(test, []);
      const response = await test.request(path, { method });
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({
        code: "no_permission",
        message: "This needs a permission you do not have.",
        permission: expect.any(String),
      });
    },
  );

  it("ADR-0047 §8: some action asks to confirm (the list below is not empty)", () => {
    expect(confirming.map(name)).toContain("POST /api/secrets/save");
    expect(asking.filter(isByCase).map(name).sort()).toEqual(Object.keys(byCase).sort());
  });

  it.each(each(confirming))(
    "RF-US-29: %s with only the SuperAdministrador, or the permission it asks for, answers 403 confirm_needed until confirmed",
    async (_, { method, path, first }) => {
      const test = await testApp();
      // One that is not exclusive comes from a common role (RF-RS-46).
      const { confirm, exclusive } = permissionCatalog;
      const asked = (guardIds(first) ?? []).filter((id) => confirm.has(id) && !exclusive.has(id));
      await holdOnly(test, asked);
      await test.db.insertInto("user_role").values({ user_id: test.userId, role_id: "superAdmin" }).execute();
      const response = await test.request(path, { method });
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({ code: "confirm_needed", permission: expect.any(String) });
      await confirmedNow(test);
      const confirmed = await test.request(path, { method });
      expect(await confirmed.json()).not.toMatchObject({ code: "confirm_needed" });
    },
  );

  it("ADR-0047 §8: what only takes power away asks for its permission, not to confirm", async () => {
    const free = asking.filter((route) => withoutConfirming.includes(name(route)));
    expect(free).toHaveLength(withoutConfirming.length);
    for (const { method, path, first } of free) {
      const test = await testApp();
      await holdOnly(test, [...(guardIds(first) ?? [])]);
      const response = await test.request(path, { method });
      expect(await response.json()).not.toMatchObject({ code: "confirm_needed" });
      expect(response.status).not.toBe(403);
    }
  });

  it.each(each(routes))("ADR-0043 §4: %s without session answers 401", async (_, { method, path }) => {
    const { request } = await testApp();
    expect((await request(path, { method, headers: { Cookie: "" } })).status).toBe(401);
  });

  it.each(each(actions))("ADR-0043 §4: %s from another site answers 403", async (_, { method, path }) => {
    const { request } = await testApp();
    for (const origin of ["https://other.example", "", "null"]) {
      expect((await request(path, { method, headers: { Origin: origin } })).status).toBe(403);
    }
  });

  it.each(each(actions))(
    "ADR-0043 §5, RF-CF-17: %s with more than requestBytes of body answers 413",
    async (_, { method, path }) => {
      const { request } = await testApp();
      const body = JSON.stringify({ text: "x".repeat(securityLimits.requestBytes) });
      expect((await request(path, { method, body })).status).toBe(413);
    },
  );
});

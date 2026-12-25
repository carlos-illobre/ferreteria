// Confirming a computer with the phone as Ferrebress mounts it (RF-US-29; ADR-0047 §8, ADR-0053 §4), through its own
// server and with the real WebAuthn checks: a change of power refused on the computer goes through once the phone put
// the fingerprint for its code, for securityLimits' confirmationMinutes (RF-CF-17), and says so in the activity; only
// this session asks for the code, from the app. RF-US-33: a stolen session of the phone cannot add its own fingerprint.
// The operations themselves: the module's own tests.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { addPerson } from "@backend/app/roleFixtures";
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { testApp } from "@backend/app/testApp";
import { softAuthenticator } from "@modules/signin/server/softAuthenticator";
import { securityLimits } from "@shared/security/securityLimits";
import {
  challengeOf,
  confirmCode,
  confirmOnPhone,
  onPhone,
  phone,
  phoneWithFingerprint,
  post,
} from "./loginAuditFixtures";
import { addPhone } from "./testPhone";

const EMAIL = "usuario2@ejemplo.com";
const giveAdmin = (app: TestApp): Promise<Response> =>
  app.request("/api/admin/giveRole", postJson({ email: EMAIL, roleId: "admin" }));
const codeOf = async (response: Response): Promise<unknown> => [
  response.status,
  ((await response.json()) as { code?: string }).code,
];

describe("confirming a computer with the phone in Ferrebress", () => {
  it("RF-US-29, RF-CF-17, RF-AU-08: the change goes through once the phone confirmed, and says how it was", async () => {
    const [app, key] = await phoneWithFingerprint();
    await addPerson(app, { id: "usuario2" });
    expect(await codeOf(await giveAdmin(app))).toEqual([403, "confirm_needed"]);
    expect((await confirmOnPhone(app, key)).status).toBe(200);
    expect((await giveAdmin(app)).status).toBe(200);
    const given = (await entriesOf(app.db)).at(-1);
    expect(given?.reasons.map(({ confirmation }) => confirmation?.method)).toContain("phone");
    const { confirmed_until: until } = await app.db
      .selectFrom("session")
      .select("confirmed_until")
      .where("device", "=", "computer")
      .executeTakeFirstOrThrow();
    const minutes = securityLimits.confirmationMinutes;
    expect(until).toBe(new Date(Date.parse("2026-12-16T15:00:00.000Z") + minutes * 60_000).toISOString());
  });

  it("RF-US-29, audit S1 SRV-6: nobody asks for the code from another site nor without this session", async () => {
    const app = await testApp();
    const ask = (headers: Record<string, string>): Promise<Response> =>
      app.request("/api/login/confirm/code", { ...post, headers });
    expect((await ask({ Origin: "https://other.example" })).status).toBe(403);
    expect((await ask({ Cookie: "" })).status).toBe(401);
  });

  it("RF-US-33, RF-US-29: a stolen session of the phone, past the Google sign-in, cannot add a fingerprint to confirm with", async () => {
    const app = await testApp();
    await addPhone(app);
    await addPerson(app, { id: "usuario2" });
    app.setNow("2026-12-16T15:11:00.000Z");
    const register = await app.request("/api/login/fingerprint/new", phone({}));
    expect(await codeOf(register)).toEqual([403, "fresh_sign_in_needed"]);
    const thief = softAuthenticator();
    const saved = await app.request(
      "/api/login/fingerprint/save",
      phone(thief.register("made-up-challenge")),
    );
    expect(await codeOf(saved)).toEqual([403, "fresh_sign_in_needed"]);
    const code = await confirmCode(app);
    await onPhone(app, "read", { code });
    expect(await codeOf(await onPhone(app, "options", { code }))).toEqual([409, "no_fingerprint"]);
    const assertion = thief.assert("made-up-challenge");
    expect(await codeOf(await onPhone(app, "confirm", { code, assertion }))).toEqual([
      403,
      "fingerprint_rejected",
    ]);
    expect(await codeOf(await giveAdmin(app))).toEqual([403, "confirm_needed"]);
  });

  it.each([
    ["confirm", { code: "AbCdEfGhIjKlMnOpQrSt-_", assertion: {} }],
    ["refuse", { code: "too-short" }],
  ])("ADR-0028 §3: %s with a body that does not match answers 400", async (step, body) => {
    const app = await testApp();
    await addPhone(app);
    expect(await codeOf(await onPhone(app, step, body))).toEqual([400, "invalid_body"]);
  });

  it("RF-US-02, RF-US-29: the code to come in is not approved as one to confirm", async () => {
    const [app, key] = await phoneWithFingerprint();
    const asked = await app.request("/api/login/qr/new", post);
    const { code } = (await asked.json()) as { code: string };
    await onPhone(app, "read", { code });
    const assertion = key.assert(await challengeOf(await onPhone(app, "options", { code })));
    expect(await codeOf(await onPhone(app, "confirm", { code, assertion }))).toEqual([410, "code_expired"]);
  });
});

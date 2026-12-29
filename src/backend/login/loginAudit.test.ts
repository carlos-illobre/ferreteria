// What the sign-in leaves in the audit (RF-AU-09, RF-AU-10, ADR-0050 §4), through Ferrebress's own server: coming in
// with Google, the fingerprint of the day or the computer's code, letting the computer in from the phone, registering
// the fingerprint and «Salir» are entries with who and from where; a fingerprint that does not match is rejected; an
// account nobody let in leaves nothing. Confirming who acts: confirmAudit.test.ts.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { testApp } from "@backend/app/testApp";
import { softAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { ComputerCode } from "@modules/signin/shared/types";
import { postJson } from "@backend/app/postJson";
import { anyone, challengeOf, newIp, phone, phoneWithFingerprint, request } from "./loginAuditFixtures";
import { asPhone } from "./testPhone";
import { signInWithGoogle } from "./testGoogle";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("the sign-in in the audit", () => {
  it("RF-AU-09: coming in with Google is an entry of whoever came in, from the new session", async () => {
    const app = await testApp();
    const { callback } = await signInWithGoogle(app, { email: "user@example.com", ip: "192.0.2.9" });
    expect(callback.headers.get("Location")).toBe("/?google=in");
    const { ref } = await app.db
      .selectFrom("session")
      .select("ref")
      .where("device", "=", "phone")
      .executeTakeFirstOrThrow();
    const [entry, ...others] = await entriesOf(app.db);
    expect(others).toEqual([]);
    expect(entry).toMatchObject({
      userId: app.userId,
      type: "login.signedInGoogle",
      group: "Ingreso",
      outcome: "done",
      where: { device: "phone", sessionRef: ref, route: "GET /api/login/google/callback" },
      reasons: anyone,
      changes: [],
    });
  });

  it("RF-AU-09: an account nobody let in leaves nothing", async () => {
    const app = await testApp();
    expect(
      (await signInWithGoogle(app, { email: "usuario9@ejemplo.com" })).callback.headers.get("Location"),
    ).toBe("/?google=denied");
    expect(await entriesOf(app.db)).toEqual([]);
  });

  it("RF-AU-09: registering the fingerprint, then putting it the next day, are entries of the phone", async () => {
    const [app, key] = await phoneWithFingerprint();
    app.setNow("2026-12-17T11:00:00.000Z");
    const asked = await app.request("/api/login/fingerprint/options", phone({}));
    const unlocked = await app.request(
      "/api/login/fingerprint/unlock",
      phone(key.assert(await challengeOf(asked))),
    );
    expect(unlocked.status).toBe(200);
    const entries = await entriesOf(app.db);
    expect(entries.map(({ type, outcome, where }) => [type, outcome, where.device])).toEqual([
      ["login.fingerprintSaved", "done", "phone"],
      ["login.unlocked", "done", "phone"],
    ]);
    expect(entries[1]).toMatchObject({ userId: app.userId, reasons: anyone, at: "2026-12-17T11:00:00.000Z" });
  });

  it("RF-AU-10: a fingerprint of the day that does not match is rejected, with whose phone it was", async () => {
    const [app] = await phoneWithFingerprint();
    app.setNow("2026-12-17T11:00:00.000Z");
    const asked = await app.request("/api/login/fingerprint/options", phone({}));
    const other = softAuthenticator().assert(await challengeOf(asked));
    expect((await app.request("/api/login/fingerprint/unlock", phone(other))).status).toBe(403);
    expect((await entriesOf(app.db)).at(-1)).toMatchObject({
      userId: app.userId,
      type: "login.unlocked",
      outcome: "rejected",
      outcomeCode: "fingerprint_rejected",
    });
  });

  it("RF-AU-09: the computer's code: the phone lets it in with the fingerprint, then the computer comes in", async () => {
    const [app, key] = await phoneWithFingerprint();
    const ip = newIp();
    const at = (body: unknown, cookie?: string): RequestInit =>
      cookie === undefined
        ? asPhone(request(body, { "X-Forwarded-For": ip }))
        : request(body, { Cookie: cookie });
    const ask = (path: string, init: RequestInit): Promise<Response> =>
      app.request(`/api/login/qr/${path}`, init);
    const code = (await (await ask("new", at({}, ""))).json()) as ComputerCode;
    await ask("read", at({ code: code.code }));
    const assertion = key.assert(await challengeOf(await ask("options", at({ code: code.code }))));
    expect((await ask("approve", at({ code: code.code, assertion }))).status).toBe(200);
    await ask("wait", at({ secret: code.secret, after: "read" }, ""));
    expect((await ask("enter", at({ secret: code.secret }, ""))).status).toBe(200);
    const entries = await entriesOf(app.db);
    expect(entries.slice(1).map(({ type, userId, where }) => [type, userId, where.device])).toEqual([
      ["login.computerApproved", app.userId, "phone"],
      ["login.signedInQr", app.userId, "computer"],
    ]);
  });

  it("RF-AU-09: «Salir» is an entry of the session that went", async () => {
    const app = await testApp();
    const { ref } = await app.db.selectFrom("session").select("ref").executeTakeFirstOrThrow();
    expect((await app.request("/api/login/signOut", postJson({}))).status).toBe(200);
    expect(await entriesOf(app.db)).toMatchObject([
      {
        type: "login.signedOut",
        outcome: "done",
        where: { device: "computer", sessionRef: ref },
        reasons: anyone,
      },
    ]);
  });
});

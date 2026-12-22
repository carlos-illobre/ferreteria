// The fingerprint as Ferrebress mounts the sign-in module (ADR-0053 §4; CU-01, CU-02, RF-US-09, RF-US-33), through
// its own server and with the real WebAuthn checks: the routes validate their bodies and replay a repeated action,
// Configuración shows the fingerprint, putting it keeps when the user was last seen, and a stolen phone cookie still
// cannot give power. The operations themselves: the module's own tests.
import { describe, expect, it } from "vitest";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { softAuthenticator, type SoftAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { Account } from "@shared/login/types";
import { addPhone, asPhone } from "./testPhone";

const post = (body: unknown, headers: Record<string, string> = {}): RequestInit =>
  asPhone({ method: "POST", body: JSON.stringify(body), headers });
const challengeOf = async (response: Response): Promise<string> =>
  ((await response.json()) as { challenge: string }).challenge;

const register = async (app: TestApp, key: SoftAuthenticator): Promise<Response> => {
  const asked = await app.request("/api/login/fingerprint/new", post({}));
  if (!asked.ok) return asked;
  return app.request("/api/login/fingerprint/save", post(key.register(await challengeOf(asked))));
};

const confirm = async (app: TestApp, key: SoftAuthenticator): Promise<Response> => {
  const asked = await app.request("/api/login/confirm/options", post({}));
  return app.request("/api/login/confirm/fingerprint", post(key.assert(await challengeOf(asked))));
};

// The test user's phone, signed in with Google at 15:00 (testApp's clock).
const phoneApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await addPhone(app);
  return app;
};

describe("the fingerprint in Ferrebress", () => {
  it("CU-02: Configuración then shows the fingerprint and the day it was registered", async () => {
    const app = await phoneApp();
    expect((await register(app, softAuthenticator())).status).toBe(200);
    const account = (await (await app.request("/api/login/account", asPhone())).json()) as Account;
    expect(account.fingerprint).toEqual({ registeredOn: "16/12" });
  });

  it("RF-US-09, CU-02: the fingerprint of the day keeps when the user was last seen", async () => {
    const app = await phoneApp();
    const key = softAuthenticator();
    await register(app, key);
    app.setNow("2026-12-17T11:00:00.000Z");
    const asked = await app.request("/api/login/fingerprint/options", post({}));
    const unlocked = await app.request(
      "/api/login/fingerprint/unlock",
      post(key.assert(await challengeOf(asked))),
    );
    expect(await unlocked.json()).toEqual({ isUnlocked: true });
    const user = await app.db.selectFrom("authorized_user").select("last_seen_at").executeTakeFirst();
    expect(user?.last_seen_at).toBe("2026-12-17T11:00:00.000Z");
  });

  it.each(["/api/login/fingerprint/save", "/api/login/fingerprint/unlock"])(
    "ADR-0028 §3: %s rejects an answer that is not WebAuthn's with 400",
    async (path) => {
      const response = await (await phoneApp()).request(path, post({ id: "x" }));
      expect([response.status, await response.json()]).toMatchObject([400, { code: "invalid_body" }]);
    },
  );

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is saved once and answered the same", async () => {
    const app = await phoneApp();
    const key = softAuthenticator();
    const asked = await app.request("/api/login/fingerprint/new", post({}));
    const body = key.register(await challengeOf(asked));
    const save = (): Promise<Response> =>
      app.request("/api/login/fingerprint/save", post(body, { "Idempotency-Key": "register" }));
    const first = await save();
    expect([first.status, await (await save()).json()]).toEqual([200, { isSaved: true }]);
  });

  it("RF-US-33, CU-01: registered right after Google, the fingerprint confirms a change of power later", async () => {
    const app = await phoneApp();
    const key = softAuthenticator();
    expect((await register(app, key)).status).toBe(200);
    app.setNow("2026-12-16T20:00:00.000Z");
    expect(await (await confirm(app, key)).json()).toEqual({ isConfirmed: true });
  });

  it("RF-US-33, SRV-1: the stolen cookie of a SuperAdministrador's phone still cannot give SuperAdministrador", async () => {
    const app = await phoneApp();
    const accomplice = await addPerson(app, { id: "accomplice" });
    app.setNow("2026-12-16T18:00:00.000Z");
    const thief = softAuthenticator();
    expect((await register(app, thief)).status).toBe(403);
    expect((await confirm(app, thief)).status).toBe(403);
    const given = await app.request("/api/admin/giveRole", post({ email: accomplice, roleId: "superAdmin" }));
    expect([given.status, await given.json()]).toMatchObject([403, { code: "confirm_needed" }]);
  });
});

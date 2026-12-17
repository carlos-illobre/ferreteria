// The phone's fingerprint, registered after its first sign-in with Google (CU-01 «la primera vez», RF-US-02;
// ADR-0031 §3), against the real server with WebAuthn's answers made up.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { Account } from "@shared/login/types";
import { addPhone, asPhone, attestation } from "./testPhone";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => vi.resetAllMocks());

const post = (body: unknown = {}, headers: Record<string, string> = {}): RequestInit =>
  asPhone({ method: "POST", body: JSON.stringify(body), headers });
const ask = async (app: TestApp): Promise<{ challenge: string }> =>
  (await app.request("/api/login/fingerprint/new", post())).json() as Promise<{ challenge: string }>;
const save = (app: TestApp, headers?: Record<string, string>): Promise<Response> =>
  app.request("/api/login/fingerprint/save", post(attestation(), headers));
const registered = { id: "made-up-credential", publicKey: new Uint8Array([1, 2, 3]), counter: 0 };
const accept = (transports?: string[]): void => {
  const credential = transports ? { ...registered, transports } : registered;
  vi.mocked(webauthn.verifyRegistrationResponse).mockResolvedValueOnce({
    verified: true,
    registrationInfo: { credential },
  } as unknown as webauthn.VerifiedRegistrationResponse);
};
const passkeys = (app: TestApp): Promise<unknown[]> => app.db.selectFrom("passkey").selectAll().execute();

const phoneApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await addPhone(app);
  return app;
};

describe("registering the fingerprint", () => {
  it("ADR-0031 §3: asks for a passkey of this phone, with the user verified, for this site", async () => {
    const options = await ask(await phoneApp());
    expect(options).toMatchObject({
      rp: { name: "Ferrebress", id: "localhost" },
      user: { name: "user@example.com" },
      attestation: "none",
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
    });
  });

  it("CU-01: the answer to that challenge is kept: the public key, never the fingerprint", async () => {
    const app = await phoneApp();
    const { challenge } = await ask(app);
    accept(["internal"]);
    const response = await save(app);
    expect(await response.json()).toEqual({ isSaved: true });
    expect(webauthn.verifyRegistrationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({
        expectedChallenge: challenge,
        expectedOrigin: "http://localhost",
        expectedRPID: "localhost",
        requireUserVerification: true,
      }),
    );
    expect(await passkeys(app)).toEqual([
      expect.objectContaining({
        id: "made-up-credential",
        user_id: app.userId,
        public_key: "AQID",
        counter: 0,
        transports: '["internal"]',
      }),
    ]);
  });

  it("CU-02: Configuración then shows the fingerprint and the day it was registered", async () => {
    const app = await phoneApp();
    await ask(app);
    accept();
    await save(app);
    const account = (await (await app.request("/api/login/account")).json()) as Account;
    expect(account.fingerprint).toEqual({ registeredOn: "16/12" });
    expect((await passkeys(app))[0]).toMatchObject({ transports: "[]" });
  });

  it("ADR-0031 §3: an answer WebAuthn does not accept is refused and nothing is kept", async () => {
    const app = await phoneApp();
    await ask(app);
    vi.mocked(webauthn.verifyRegistrationResponse).mockRejectedValueOnce(new Error("bad signature"));
    const response = await save(app);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "fingerprint_rejected" });
    expect(await passkeys(app)).toEqual([]);
  });

  it("ADR-0031 §3: an answer without asking first is refused", async () => {
    accept();
    expect((await save(await phoneApp())).status).toBe(400);
  });

  it.each([
    ["already used", async (app: TestApp) => (accept(), void (await save(app)))],
    ["5 minutes old", async (app: TestApp) => app.setNow("2026-12-16T15:05:00.000Z")],
  ])("ADR-0031 §3: an answer to a challenge %s is refused", async (_, before) => {
    const app = await phoneApp();
    await ask(app);
    await before(app);
    accept();
    expect((await save(app)).status).toBe(400);
  });

  it("RF-US-02: the computer registers no fingerprint", async () => {
    const app = await testApp();
    const asComputer = { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } };
    expect((await app.request("/api/login/fingerprint/new", asComputer)).status).toBe(403);
    const saved = await app.request("/api/login/fingerprint/save", {
      ...asComputer,
      body: JSON.stringify(attestation()),
    });
    expect(await saved.json()).toMatchObject({ code: "phone_only" });
  });

  it("RF-US-02, RF-US-09: a phone not unlocked today (Google from an earlier day) gets 401 session_expired", async () => {
    const app = await phoneApp();
    app.setNow("2026-12-17T11:00:00.000Z");
    const response = await app.request("/api/login/fingerprint/new", post());
    expect([response.status, await response.json()]).toMatchObject([401, { code: "session_expired" }]);
  });

  it("ADR-0028 §3: an answer that is not WebAuthn's is rejected with 400", async () => {
    const app = await phoneApp();
    await ask(app);
    const response = await app.request("/api/login/fingerprint/save", post({ id: "x" }));
    expect(await response.json()).toMatchObject({ code: "invalid_body" });
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is saved once", async () => {
    const app = await phoneApp();
    await ask(app);
    accept();
    const first = await save(app, { "Idempotency-Key": "register" });
    const again = await save(app, { "Idempotency-Key": "register" });
    expect(await again.json()).toEqual(await first.json());
    expect(webauthn.verifyRegistrationResponse).toHaveBeenCalledTimes(1);
  });
});

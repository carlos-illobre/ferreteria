// The phone's fingerprint, registered after its first sign-in with Google (CU-01 «la primera vez», RF-US-02;
// ADR-0031 §3), through the module's operations with WebAuthn's answers made up.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { attestation } from "./passkeyFixtures";
import { testHost, type TestHost } from "./signinFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => vi.resetAllMocks());

interface Phone {
  host: TestHost;
  cookie: string;
}

const ask = async ({ host, cookie }: Phone): Promise<{ challenge: string }> =>
  (await host.post("/fingerprint/new", { cookie })).json() as Promise<{ challenge: string }>;
const save = ({ host, cookie }: Phone): Promise<Response> =>
  host.post("/fingerprint/save", { cookie, body: attestation() });
const registered = { id: "made-up-credential", publicKey: new Uint8Array([1, 2, 3]), counter: 0 };
const accept = (transports?: string[]): void => {
  const credential = transports ? { ...registered, transports } : registered;
  vi.mocked(webauthn.verifyRegistrationResponse).mockResolvedValueOnce({
    verified: true,
    registrationInfo: { credential },
  } as unknown as webauthn.VerifiedRegistrationResponse);
};
const passkeys = ({ host }: Phone): Promise<unknown[]> => host.db.selectFrom("passkey").selectAll().execute();

// Signed in with Google on the phone just now.
const newPhone = async (): Promise<Phone> => {
  const host = await testHost();
  return { host, cookie: (await host.enter("u1", "phone")).cookie };
};

describe("registering the fingerprint", () => {
  it("ADR-0031 §3: asks for a passkey of this phone, with the user verified, for this site", async () => {
    const options = await ask(await newPhone());
    expect(options).toMatchObject({
      rp: { name: "Notas", id: "localhost" },
      user: { name: "usuario1@ejemplo.com" },
      attestation: "none",
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
    });
  });

  it("CU-01: the answer to that challenge is kept: the public key, never the fingerprint", async () => {
    const phone = await newPhone();
    const { challenge } = await ask(phone);
    accept(["internal"]);
    const response = await save(phone);
    expect(await response.json()).toEqual({ isSaved: true });
    expect(webauthn.verifyRegistrationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({
        expectedChallenge: challenge,
        expectedOrigin: "http://localhost",
        expectedRPID: "localhost",
        requireUserVerification: true,
      }),
    );
    expect(await passkeys(phone)).toEqual([
      {
        id: "made-up-credential",
        user_id: "u1",
        public_key: "AQID",
        counter: 0,
        transports: '["internal"]',
        created_at: "2026-12-16T15:00:00.000Z",
      },
    ]);
  });

  it("ADR-0031 §3, A6: on the server's domain, the passkey is for that domain, over HTTPS", async () => {
    const { host, cookie } = await newPhone();
    const asked = await host.post("http://notas.example/fingerprint/new", { cookie });
    expect(await asked.json()).toMatchObject({ rp: { id: "notas.example" } });
    accept();
    await host.post("http://notas.example/fingerprint/save", { cookie, body: attestation() });
    expect(webauthn.verifyRegistrationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedOrigin: "https://notas.example", expectedRPID: "notas.example" }),
    );
  });

  it("CU-02: a passkey that names no transports is kept with none", async () => {
    const phone = await newPhone();
    await ask(phone);
    accept();
    await save(phone);
    expect((await passkeys(phone))[0]).toMatchObject({ transports: "[]" });
  });

  it("ADR-0031 §3: an answer WebAuthn does not accept is refused and nothing is kept", async () => {
    const phone = await newPhone();
    await ask(phone);
    vi.mocked(webauthn.verifyRegistrationResponse).mockRejectedValueOnce(new Error("bad signature"));
    const response = await save(phone);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "fingerprint_rejected" });
    expect(await passkeys(phone)).toEqual([]);
  });

  it("ADR-0031 §3: an answer without asking first is refused", async () => {
    accept();
    expect((await save(await newPhone())).status).toBe(400);
  });

  it.each([
    ["already used", async (phone: Phone) => (accept(), void (await save(phone)))],
    ["5 minutes old", async ({ host }: Phone) => host.setNow("2026-12-16T15:05:00.000Z")],
  ])("ADR-0031 §3: an answer to a challenge %s is refused", async (_, before) => {
    const phone = await newPhone();
    await ask(phone);
    await before(phone);
    accept();
    expect((await save(phone)).status).toBe(400);
  });

  it("RF-US-02: the computer registers no fingerprint", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "computer");
    expect((await host.post("/fingerprint/new", { cookie })).status).toBe(403);
    const saved = await host.post("/fingerprint/save", { cookie, body: attestation() });
    expect(await saved.json()).toMatchObject({ code: "phone_only" });
  });

  it("RF-US-02, RF-US-09: a phone not unlocked today (Google from an earlier day) gets 401 session_expired", async () => {
    const phone = await newPhone();
    phone.host.setNow("2026-12-17T11:00:00.000Z");
    const response = await phone.host.post("/fingerprint/new", { cookie: phone.cookie });
    expect([response.status, await response.json()]).toMatchObject([401, { code: "session_expired" }]);
  });
});

// The fingerprint once a day on the phone (RF-US-09; ADR-0031 §2–3, §8): a locked phone session is unlocked until the
// host's end of the day by a fingerprint answering the challenge just given, from one of this user's passkeys.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addPasskey, assertion } from "./passkeyFixtures";
import { testHost, type TestHost } from "./signinFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => vi.resetAllMocks());

interface Phone {
  host: TestHost;
  cookie: string;
}

const ask = ({ host, cookie }: Phone): Promise<Response> => host.post("/fingerprint/options", { cookie });
const unlock = ({ host, cookie }: Phone): Promise<Response> =>
  host.post("/fingerprint/unlock", { cookie, body: assertion() });
const accept = (): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValueOnce({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
};
const isIn = async ({ host, cookie }: Phone): Promise<boolean> => (await host.send("/me", cookie)).ok;

// The next morning: the phone signed in yesterday is locked.
const lockedPhone = async (): Promise<Phone> => {
  const host = await testHost();
  const { cookie } = await host.enter("u1", "phone");
  await addPasskey(host.db, "u1");
  host.setNow("2026-12-17T11:00:00.000Z");
  return { host, cookie };
};

describe("the fingerprint of the day", () => {
  it("RF-US-09: the next day the phone is locked until the fingerprint, then open until the end of the day", async () => {
    const phone = await lockedPhone();
    expect(await isIn(phone)).toBe(false);
    const options = (await (await ask(phone)).json()) as { challenge: string };
    expect(options).toMatchObject({
      rpId: "localhost",
      userVerification: "required",
      allowCredentials: [{ id: "made-up-credential", type: "public-key", transports: ["internal"] }],
    });
    accept();
    expect(await (await unlock(phone)).json()).toEqual({ isUnlocked: true });
    expect(webauthn.verifyAuthenticationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({
        expectedChallenge: options.challenge,
        expectedOrigin: "http://localhost",
        expectedRPID: "localhost",
        requireUserVerification: true,
        credential: {
          id: "made-up-credential",
          publicKey: new TextEncoder().encode("made-up-key"),
          counter: 4,
          transports: ["internal"],
        },
      }),
    );
    expect(await isIn(phone)).toBe(true);
    phone.host.setNow("2026-12-17T23:59:00.000Z");
    expect(await isIn(phone)).toBe(true);
    phone.host.setNow("2026-12-18T00:00:00.000Z");
    expect(await isIn(phone)).toBe(false);
  });

  it("RF-US-09: keeps the passkey's new counter and tells the host the person was seen", async () => {
    const phone = await lockedPhone();
    await ask(phone);
    accept();
    await unlock(phone);
    expect(await phone.host.db.selectFrom("passkey").select("counter").executeTakeFirst()).toEqual({
      counter: 5,
    });
    // Signing in, then the fingerprint.
    expect(phone.host.seen).toEqual(["u1", "u1"]);
  });

  it("RF-US-09: the fingerprint never takes the session past its 30 days", async () => {
    const phone = await lockedPhone();
    phone.host.setNow("2027-01-15T12:00:00.000Z");
    await ask(phone);
    accept();
    await unlock(phone);
    const session = await phone.host.db.selectFrom("session").select("unlocked_until").executeTakeFirst();
    expect(session?.unlocked_until).toBe("2027-01-15T15:00:00.000Z");
  });
});

describe("no fingerprint to unlock with: Google again", () => {
  it.each<[string, (host: TestHost) => Promise<unknown>]>([
    ["no session on this phone", ({ db }) => db.deleteFrom("session").execute()],
    ["a session past its 30 days", async (host) => host.setNow("2027-01-15T15:00:00.000Z")],
    [
      "a removed account",
      async ({ accounts }) => accounts.set("u1", { email: "usuario1@ejemplo.com", isRemoved: true }),
    ],
    ["an account the host no longer has", async ({ accounts }) => accounts.delete("u1")],
    ["no passkey registered", ({ db }) => db.deleteFrom("passkey").execute()],
  ])("RF-US-09: with %s the phone is told to sign in again (401)", async (_, change) => {
    const phone = await lockedPhone();
    await change(phone.host);
    expect((await ask(phone)).status).toBe(401);
  });

  it("RF-US-09: without any cookie there is nothing to unlock", async () => {
    const { host } = await lockedPhone();
    expect((await host.post("/fingerprint/options", { cookie: "" })).status).toBe(401);
  });

  it("RF-US-02: a computer's session is not unlocked with a fingerprint", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "computer");
    expect((await host.post("/fingerprint/options", { cookie })).status).toBe(401);
  });
});

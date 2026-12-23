// The fingerprint again to confirm who acts (RF-US-29; ADR-0047 §8, ADR-0031 §3, §8; ADR-0050 §4): a fresh challenge
// for this user's passkeys, answered by one of them with the user verified, confirms this session for
// confirmationMinutes, keeping that it was the fingerprint, and no other session of the same user.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { addPasskey, assertion } from "./passkeyFixtures";
import { hostNow, testHost, type TestHost } from "./signinFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => vi.resetAllMocks());

interface Phone {
  host: TestHost;
  cookie: string;
}

const confirmedAt = new Date(
  Date.parse(hostNow) + defaultSigninLimits.confirmationMinutes * 60_000,
).toISOString();
const options = ({ host, cookie }: Phone): Promise<Response> => host.post("/confirm/options", { cookie });
const answer = ({ host, cookie }: Phone, ip = "198.51.100.20", id?: string): Promise<Response> =>
  host.post("/confirm/fingerprint", { cookie, body: assertion(id), ip });
const accept = (): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValueOnce({
    verified: true,
    authenticationInfo: { newCounter: 9 },
  } as webauthn.VerifiedAuthenticationResponse);
};
const confirmations = async ({ host }: Phone): Promise<object[]> =>
  host.db.selectFrom("session").select(["confirmed_until", "confirmed_with"]).execute();
const unconfirmed = { confirmed_until: null, confirmed_with: null };

const phone = async ({ hasPasskey = true } = {}): Promise<Phone> => {
  const host = await testHost();
  if (hasPasskey) await addPasskey(host.db, "u1");
  return { host, cookie: (await host.enter("u1", "phone")).cookie };
};

describe("confirming with the fingerprint", () => {
  it("RF-US-29, ADR-0050 §4: asks for this user's passkeys with user verification, and confirms for confirmationMinutes", async () => {
    const at = await phone();
    const asked = (await (await options(at)).json()) as { challenge: string };
    expect(asked).toMatchObject({
      userVerification: "required",
      allowCredentials: [{ id: "made-up-credential", type: "public-key" }],
    });
    accept();
    expect(await (await answer(at)).json()).toEqual({ isConfirmed: true });
    expect(webauthn.verifyAuthenticationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedChallenge: asked.challenge, requireUserVerification: true }),
    );
    expect(await confirmations(at)).toEqual([
      { confirmed_until: confirmedAt, confirmed_with: "fingerprint" },
    ]);
    expect(await at.host.db.selectFrom("passkey").select("counter").executeTakeFirst()).toEqual({
      counter: 9,
    });
    expect(await (await at.host.send("/me", at.cookie)).json()).toMatchObject({ isConfirmed: true });
  });

  it("RF-US-29: only this session: another device of the same person stays unconfirmed", async () => {
    const at = await phone();
    await at.host.enter("u1", "computer");
    await options(at);
    accept();
    await answer(at);
    const rows = await at.host.db.selectFrom("session").select(["device", "confirmed_with"]).execute();
    expect(rows).toEqual([
      { device: "phone", confirmed_with: "fingerprint" },
      { device: "computer", confirmed_with: null },
    ]);
  });

  it("RF-US-29: without a fingerprint registered there is nothing to confirm with (409)", async () => {
    const response = await options(await phone({ hasPasskey: false }));
    expect([response.status, await response.json()]).toMatchObject([409, { code: "no_fingerprint" }]);
  });

  it.each([
    ["a refused fingerprint", { isAsked: true, isAccepted: false, id: "made-up-credential" }],
    ["an answer without asking first", { isAsked: false, isAccepted: true, id: "made-up-credential" }],
    ["another person's passkey", { isAsked: true, isAccepted: true, id: "other-credential" }],
  ])("RF-US-29: %s confirms nothing (403)", async (_, { isAsked, isAccepted, id }) => {
    const at = await phone();
    await addPasskey(at.host.db, "u2", "other-credential");
    if (isAsked) await options(at);
    if (isAccepted) accept();
    const response = await answer(at, "198.51.100.21", id);
    expect([response.status, await response.json()]).toMatchObject([403, { code: "fingerprint_rejected" }]);
    expect(await confirmations(at)).toEqual([unconfirmed]);
  });

  it("ADR-0031 §8: after 10 refused answers from one address, it waits", async () => {
    const at = await phone();
    for (let attempt = 0; attempt < 10; attempt += 1) await answer(at, "198.51.100.22", "unknown");
    await options(at);
    accept();
    const response = await answer(at, "198.51.100.22");
    expect([response.status, await response.json()]).toMatchObject([429, { code: "too_many_attempts" }]);
  });
});

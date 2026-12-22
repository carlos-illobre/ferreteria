// The fingerprint again before a change of power (RF-US-29; ADR-0047 §8, ADR-0031 §3, §8): a fresh challenge for
// this user's passkeys, answered by one of them with the user verified, confirms this session for confirmationMinutes (securityLimits), and no
// other session of the same user.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addSession } from "@backend/app/eventsFixtures";
import { hashToken } from "@modules/signin/server/hashToken";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { securityLimits } from "@shared/security/securityLimits";
import { addPasskey, assertion } from "./testPhone";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => vi.resetAllMocks());

// The instant these minutes after testApp's 15:00.
const minutesAfter = (minutes: number): string =>
  new Date(Date.parse("2026-12-16T15:00:00.000Z") + minutes * 60_000).toISOString();
const options = (app: TestApp): Promise<Response> => app.request("/api/login/confirm/options", postJson({}));
const answer = (app: TestApp, ip = "198.51.100.20", id?: string): Promise<Response> =>
  app.request("/api/login/confirm/fingerprint", postJson(assertion(id), { "X-Forwarded-For": ip }));
const accept = (): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValueOnce({
    verified: true,
    authenticationInfo: { newCounter: 9 },
  } as webauthn.VerifiedAuthenticationResponse);
};
const confirmedUntil = async ({ db }: TestApp, tokenHash?: string): Promise<(string | null)[]> =>
  (
    await db
      .selectFrom("session")
      .select("confirmed_until")
      .$if(tokenHash !== undefined, (query) => query.where("token_hash", "=", tokenHash as string))
      .execute()
  ).map(({ confirmed_until }) => confirmed_until);

const withPasskey = async (): Promise<TestApp> => {
  const app = await testApp();
  await addPasskey(app, app.userId);
  return app;
};

describe("confirming with the fingerprint", () => {
  it("RF-US-29, RF-CF-17: asks for this user's passkeys with user verification, and confirms for confirmationMinutes", async () => {
    const app = await withPasskey();
    const asked = (await (await options(app)).json()) as { challenge: string };
    expect(asked).toMatchObject({
      userVerification: "required",
      allowCredentials: [{ id: "made-up-credential", type: "public-key" }],
    });
    accept();
    expect(await (await answer(app)).json()).toEqual({ isConfirmed: true });
    expect(webauthn.verifyAuthenticationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedChallenge: asked.challenge, requireUserVerification: true }),
    );
    expect(await confirmedUntil(app)).toEqual([minutesAfter(securityLimits.confirmationMinutes)]);
    expect(await app.db.selectFrom("passkey").select("counter").executeTakeFirst()).toEqual({ counter: 9 });
  });

  it("RF-US-29: only this session: another device of the same person stays unconfirmed", async () => {
    const app = await withPasskey();
    const other = await addSession(app, "phone");
    await options(app);
    accept();
    await answer(app);
    const token = other["Cookie"]?.split("=")[1] ?? "";
    expect(await confirmedUntil(app, hashToken(token))).toEqual([null]);
  });

  it("RF-US-29: without a fingerprint registered there is nothing to confirm with (409)", async () => {
    const app = await testApp();
    const response = await options(app);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "no_fingerprint" });
  });

  it.each([
    ["a refused fingerprint", { isAsked: true, isAccepted: false, id: "made-up-credential" }],
    ["an answer without asking first", { isAsked: false, isAccepted: true, id: "made-up-credential" }],
    ["another person's passkey", { isAsked: true, isAccepted: true, id: "other-credential" }],
  ])("RF-US-29: %s confirms nothing (403)", async (_, { isAsked, isAccepted, id }) => {
    const app = await withPasskey();
    await app.db
      .insertInto("authorized_user")
      .values({ id: "someone-else", email: "other@example.com", created_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    await addPasskey(app, "someone-else", "other-credential");
    if (isAsked) await options(app);
    if (isAccepted) accept();
    const response = await answer(app, "198.51.100.21", id);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "fingerprint_rejected" });
    expect(await confirmedUntil(app)).toEqual([null]);
  });

  it("ADR-0031 §8: after 10 refused answers from one address, it waits", async () => {
    const app = await withPasskey();
    for (let attempt = 0; attempt < 10; attempt += 1) await answer(app, "198.51.100.22", "unknown");
    await options(app);
    accept();
    expect((await answer(app, "198.51.100.22")).status).toBe(429);
  });
});

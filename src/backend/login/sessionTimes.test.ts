// How long what Google sign-in leaves lasts, from securityLimits (RF-CF-17; RF-US-05, RF-US-09; ADR-0043 §4): the
// start's cookie googleReturnMinutes; the phone's session phoneSessionDays (its cookie too), unlocked until 23:59 in
// Argentina; the computer's, a cookie that goes when Chrome closes and computerSessionDays on the server.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp } from "@backend/app/testApp";
import { securityLimits } from "@shared/security/securityLimits";
import { signInWithGoogle } from "./testGoogle";

const { phoneSessionDays, computerSessionDays, googleReturnMinutes } = securityLimits;
const day = 86_400;
// testApp's clock: 15:00.
const daysAfter = (days: number): string =>
  new Date(Date.parse("2026-12-16T15:00:00.000Z") + days * day * 1000).toISOString();
const maxAgeOf = (cookie: string | undefined): string | undefined => /Max-Age=(\d+);/.exec(cookie ?? "")?.[1];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("how long a Google sign-in lasts", () => {
  it("ADR-0043 §4, RF-CF-17: the start's cookie lasts googleReturnMinutes", async () => {
    const { start } = await signInWithGoogle(await testApp(), { email: "user@example.com" });
    expect(maxAgeOf(start.headers.getSetCookie()[0])).toBe(String(googleReturnMinutes * 60));
  });

  it("RF-US-09, RF-CF-17: on the phone the session lasts phoneSessionDays, unlocked until 23:59 in Argentina", async () => {
    const app = await testApp();
    const { callback } = await signInWithGoogle(app, { email: "user@example.com" });
    expect(maxAgeOf(callback.headers.getSetCookie()[1])).toBe(String(phoneSessionDays * day));
    const session = await app.db
      .selectFrom("session")
      .select(["expires_at", "unlocked_until"])
      .where("device", "=", "phone")
      .execute();
    expect(session).toEqual([
      { expires_at: daysAfter(phoneSessionDays), unlocked_until: "2026-12-17T02:59:59.999Z" },
    ]);
  });

  it("RF-US-05, RF-CF-17: on the computer the cookie goes when Chrome closes; the server ends it after computerSessionDays", async () => {
    const app = await testApp();
    const { callback } = await signInWithGoogle(app, { email: "user@example.com", device: "computer" });
    expect(callback.headers.getSetCookie()[1]).toMatch(
      /^__Host-session=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
    const [session] = await app.db
      .selectFrom("session")
      .select(["expires_at", "unlocked_until"])
      .orderBy("created_at", "desc")
      .execute();
    const until = daysAfter(computerSessionDays);
    expect(session).toEqual({ expires_at: until, unlocked_until: until });
  });
});

// CU-28, ADR-0062 §2: the return from Google is of the session that started it, and which mailbox stays when another connects. Google is invented.
import { afterEach, describe, expect, it, vi } from "vitest";
import { addSession } from "@backend/app/eventsFixtures";
import { securityLimits } from "@shared/security/securityLimits";
import {
  connectedMail,
  consentOf,
  madeUpClient,
  madeUpCode,
  madeUpRefresh,
  mailActivity,
  mailTest,
} from "./mailFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("the return from Google", () => {
  it("ADR-0062 §2: the return is of the session that started it, once and within its minutes", async () => {
    const test = await mailTest();
    await test.post("client", madeUpClient);
    const entries = (await mailActivity(test)).length;
    const other = await addSession(test.app, "computer");
    const backTo = async (state: string | null, headers = {}): Promise<string | null> => {
      const back = await test.app.request(`/api/mail/callback?code=${madeUpCode}&state=${state}`, {
        headers,
      });
      return back.headers.get("Location");
    };
    const stolen = (await consentOf(test)).get("state");
    expect(await backTo(stolen, other)).toBe("/secrets?mail=notConnected");
    expect(await backTo(stolen)).toBe("/secrets?mail=notConnected");
    expect((await test.app.request("/api/mail/callback")).headers.get("Location")).toBe(
      "/secrets?mail=notConnected",
    );
    const late = (await consentOf(test)).get("state");
    const lasts = securityLimits.mailConnectStateMinutes * 60_000;
    test.app.setNow(new Date(Date.parse("2026-12-16T15:00:00.000Z") + lasts).toISOString());
    expect(await backTo(late)).toBe("/secrets?mail=notConnected");
    expect((await test.shown()).connection).toBe("disconnected");
    // Nobody of this session asked for it: nothing to write.
    expect(await mailActivity(test)).toHaveLength(entries);
  });

  it("ADR-0062 §2: another mailbox takes its place and the one before is given back; the same one is not", async () => {
    const test = await connectedMail();
    await test.connect();
    expect(test.google.revoked).toEqual([]);
    test.google.consent = { scope: "openid" };
    expect(await test.connect()).toBe("/secrets?mail=noSending");
    expect([test.google.revoked, (await test.shown()).connection]).toEqual([[], "connected"]);
    test.google.consent = { email: "otro@ejemplo.com", refreshToken: "otro-refresco" };
    await test.connect();
    expect(test.google.revoked).toEqual([madeUpRefresh]);
    expect((await test.shown()).mailbox?.address).toBe("otro@ejemplo.com");
  });
});
